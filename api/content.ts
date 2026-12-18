import type { VercelRequest, VercelResponse } from '@vercel/node'
import { authorizeAdminRequest, isHttpsRequest } from './_lib/auth.js'
import { validateAndSanitizeContent } from './_lib/contentSchema.js'
import {
  applyCorsAndPreflight,
  checkRateLimit,
  createSecurityKv,
  getClientIp,
  recordSecurityEvent,
} from './_lib/security.js'

const KEY = 'portfolio-content'
const MAX_BODY_BYTES = 4_718_592 // 4.5 MB cap

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCorsAndPreflight(req.method, req.headers, res, { publicGet: true })) return

  const kv = createSecurityKv()
  const ip = getClientIp(req.headers, req.socket?.remoteAddress)
  res.setHeader('x-content-type-options', 'nosniff')

  switch (req.method) {
    case 'GET': {
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=300')
      if (!kv) {
        res.status(200).json({ content: null })
        return
      }
      try {
        const raw = await kv.get<unknown>(KEY)
        let content: unknown = null
        if (typeof raw === 'string') {
          content = JSON.parse(raw)
        } else if (raw && typeof raw === 'object') {
          content = raw
        }
        res.status(200).json({ content })
      } catch {
        res.status(200).json({ content: null })
      }
      return
    }

    case 'PUT': {
      res.setHeader('Cache-Control', 'no-store')
      const rl = await checkRateLimit(`content-mut:${ip}`, 40, 60_000)
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.retryAfterSec))
        await recordSecurityEvent('rate_limited', 'medium', 'Rate limit hit on PUT /api/content', ip)
        res.status(429).json({ error: 'Too many requests', retryAfterSec: rl.retryAfterSec })
        return
      }

      const auth = await authorizeAdminRequest(req.headers, { requireCsrf: true })
      if (!auth.ok) {
        const evtType = auth.status === 403 ? 'csrf_blocked' : 'unauthorized_access'
        await recordSecurityEvent(evtType, 'high', `Blocked PUT /api/content (${auth.status})`, ip)
        res.status(auth.status).json({ error: auth.reason || 'unauthorized' })
        return
      }
      if (!kv) {
        res.status(503).json({ error: 'KV storage is not configured on the server' })
        return
      }

      const rawStr = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {})
      if (Buffer.byteLength(rawStr, 'utf8') > MAX_BODY_BYTES) {
        res.status(413).json({ error: 'Content payload exceeds 4.5 MB limit' })
        return
      }

      let body: unknown
      try {
        body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
      } catch {
        res.status(400).json({ error: 'invalid JSON payload' })
        return
      }

      const validation = validateAndSanitizeContent(body)
      if (!validation.ok) {
        await recordSecurityEvent('validation_rejected', 'medium', `Rejected /api/content: ${validation.error}`, ip)
        res.status(400).json({ error: validation.error })
        return
      }

      await kv.set(KEY, JSON.stringify(validation.value), { px: 365 * 24 * 60 * 60 * 1000 })
      await recordSecurityEvent('content_updated', 'info', 'Portfolio content saved to KV storage', ip)
      res.status(200).json({ ok: true })
      return
    }

    case 'DELETE': {
      res.setHeader('Cache-Control', 'no-store')
      const rl = await checkRateLimit(`content-del:${ip}`, 10, 60_000)
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.retryAfterSec))
        res.status(429).json({ error: 'Too many requests', retryAfterSec: rl.retryAfterSec })
        return
      }

      const auth = await authorizeAdminRequest(req.headers, { requireCsrf: true, requireReauth: true })
      if (!auth.ok) {
        const evtType = auth.status === 403 ? 'csrf_blocked' : 'unauthorized_access'
        await recordSecurityEvent(evtType, 'high', `Blocked DELETE /api/content (${auth.status})`, ip)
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
      await kv.del(KEY)
      await recordSecurityEvent('content_reset', 'medium', 'Portfolio content override reset to shipped defaults', ip)
      res.setHeader('X-Transport-Secure', String(isHttpsRequest(req.headers)))
      res.status(200).json({ ok: true })
      return
    }

    default:
      res.status(405).json({ error: 'method not allowed' })
  }
}
