import type { VercelRequest, VercelResponse } from '@vercel/node'
import { authorizeAdminRequest } from './_lib/auth.js'
import {
  applyCorsAndPreflight,
  checkRateLimit,
  createSecurityKv,
  getClientIp,
  hasDangerousPrototypeKey,
  recordSecurityEvent,
  stripDangerousKeys,
} from './_lib/security.js'
import {
  cloneThemeConfig,
  DEFAULT_THEME,
  sanitizeThemeConfig,
  validateThemeStrict,
  type PersistedThemeRecord,
} from './_lib/themeSchema.js'

const THEME_KEY = 'portfolio-theme-config-v1'
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000
const MAX_THEME_BYTES = 131_072 // 128 KB max

function normalizeRecord(raw: unknown): PersistedThemeRecord | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  if (!obj.published) return null
  const published = sanitizeThemeConfig(obj.published, DEFAULT_THEME)
  const draft = obj.draft ? sanitizeThemeConfig(obj.draft, published) : null
  const updatedAt = typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString()
  return { published, draft, updatedAt }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const scope = typeof req.query?.scope === 'string' ? req.query.scope : 'public'
  if (applyCorsAndPreflight(req.method, req.headers, res, { publicGet: scope !== 'admin' })) return

  const kv = createSecurityKv()
  const ip = getClientIp(req.headers, req.socket?.remoteAddress)
  res.setHeader('x-content-type-options', 'nosniff')

  switch (req.method) {
    case 'GET': {
      if (scope === 'admin') {
        const auth = await authorizeAdminRequest(req.headers, { requireCsrf: false })
        if (!auth.ok) {
          await recordSecurityEvent('unauthorized_access', 'medium', 'Blocked admin theme GET', ip)
          res.status(auth.status).json({ error: auth.reason || 'unauthorized' })
          return
        }
        res.setHeader('Cache-Control', 'no-store')
        if (!kv) {
          res.status(200).json({ record: null })
          return
        }
        try {
          const raw = await kv.get<unknown>(THEME_KEY)
          const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
          res.status(200).json({ record: normalizeRecord(parsed) })
        } catch {
          res.status(200).json({ record: null })
        }
        return
      }

      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=300')
      if (!kv) {
        res.status(200).json({ published: null, updatedAt: null })
        return
      }
      try {
        const raw = await kv.get<unknown>(THEME_KEY)
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
        const record = normalizeRecord(parsed)
        res.status(200).json({
          published: record ? record.published : null,
          updatedAt: record ? record.updatedAt : null,
        })
      } catch {
        res.status(200).json({ published: null, updatedAt: null })
      }
      return
    }

    case 'PUT': {
      res.setHeader('Cache-Control', 'no-store')
      const rl = await checkRateLimit(`theme-mut:${ip}`, 40, 60_000)
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.retryAfterSec))
        res.status(429).json({ error: 'Too many requests', retryAfterSec: rl.retryAfterSec })
        return
      }

      const auth = await authorizeAdminRequest(req.headers, { requireCsrf: true })
      if (!auth.ok) {
        const evtType = auth.status === 403 ? 'csrf_blocked' : 'unauthorized_access'
        await recordSecurityEvent(evtType, 'high', `Blocked PUT /api/theme (${auth.status})`, ip)
        res.status(auth.status).json({ error: auth.reason || 'unauthorized' })
        return
      }
      if (!kv) {
        res.status(503).json({ error: 'KV storage is not configured on the server' })
        return
      }

      const rawStr = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {})
      if (Buffer.byteLength(rawStr, 'utf8') > MAX_THEME_BYTES) {
        res.status(413).json({ error: 'Theme payload too large' })
        return
      }

      let body: unknown
      try {
        body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
      } catch {
        res.status(400).json({ error: 'invalid JSON payload' })
        return
      }
      if (hasDangerousPrototypeKey(body)) {
        await recordSecurityEvent('validation_rejected', 'high', 'Blocked prototype key in /api/theme', ip)
        res.status(400).json({ error: 'Forbidden key in payload' })
        return
      }

      const obj = (body && typeof body === 'object' ? stripDangerousKeys(body) : {}) as Record<string, unknown>
      const action = obj.action
      if (action !== 'save_draft' && action !== 'publish' && action !== 'reset') {
        res.status(400).json({ error: 'action must be save_draft, publish, or reset' })
        return
      }

      let existing: PersistedThemeRecord | null = null
      try {
        const rawExisting = await kv.get<unknown>(THEME_KEY)
        existing = normalizeRecord(typeof rawExisting === 'string' ? JSON.parse(rawExisting) : rawExisting)
      } catch {
        existing = null
      }

      const now = new Date().toISOString()
      let nextRecord: PersistedThemeRecord

      if (action === 'reset') {
        nextRecord = {
          published: cloneThemeConfig(DEFAULT_THEME),
          draft: cloneThemeConfig(DEFAULT_THEME),
          updatedAt: now,
        }
      } else {
        const check = validateThemeStrict(obj.theme)
        if (!check.ok) {
          await recordSecurityEvent('validation_rejected', 'medium', `Rejected theme payload: ${check.error}`, ip)
          res.status(400).json({ error: check.error })
          return
        }
        if (action === 'save_draft') {
          nextRecord = {
            published: existing ? existing.published : cloneThemeConfig(DEFAULT_THEME),
            draft: check.config,
            updatedAt: now,
          }
        } else {
          nextRecord = {
            published: check.config,
            draft: check.config,
            updatedAt: now,
          }
        }
      }

      await kv.set(THEME_KEY, JSON.stringify(nextRecord), { px: ONE_YEAR_MS })
      await recordSecurityEvent(
        action === 'save_draft' ? 'theme_draft' : action === 'reset' ? 'theme_reset' : 'theme_published',
        'info',
        `Theme ${action}: ${nextRecord.published.name}`,
        ip
      )
      res.status(200).json({ ok: true, record: nextRecord })
      return
    }

    case 'DELETE': {
      res.setHeader('Cache-Control', 'no-store')
      const rl = await checkRateLimit(`theme-del:${ip}`, 10, 60_000)
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.retryAfterSec))
        res.status(429).json({ error: 'Too many requests', retryAfterSec: rl.retryAfterSec })
        return
      }
      const auth = await authorizeAdminRequest(req.headers, { requireCsrf: true, requireReauth: true })
      if (!auth.ok) {
        res.status(auth.status).json({
          error: auth.reason || 'unauthorized',
          reauthRequired: auth.status === 428 || undefined,
        })
        return
      }
      if (!kv) {
        res.status(503).json({ error: 'KV storage is not configured on the server' })
        return
      }
      await kv.del(THEME_KEY)
      await recordSecurityEvent('theme_reset', 'medium', 'Theme configuration deleted from KV storage', ip)
      res.status(200).json({ ok: true })
      return
    }

    default:
      res.status(405).json({ error: 'method not allowed' })
  }
}
