import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  authorizeAdminRequest,
  buildCsrfCookieHeader,
  buildReauthCookieHeader,
  buildSessionCookieHeader,
  isHttpsRequest,
} from './_lib/auth.js'
import {
  applyCorsAndPreflight,
  bumpSessionVersion,
  checkRateLimit,
  clearSecurityEvents,
  getClientIp,
  isAllowlistedCrossOrigin,
  recordSecurityEvent,
} from './_lib/security.js'
import { buildSecurityPostureReport } from './_lib/securityPosture.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (applyCorsAndPreflight(req.method, req.headers, res)) return

  const ip = getClientIp(req.headers, req.socket?.remoteAddress)
  const secure = isHttpsRequest(req.headers)
  const crossSite = isAllowlistedCrossOrigin(req.headers).crossOrigin
  res.setHeader('cache-control', 'no-store')
  res.setHeader('x-content-type-options', 'nosniff')

  if (req.method === 'GET') {
    const rl = await checkRateLimit(`sec-get:${ip}`, 30, 60_000)
    if (!rl.allowed) {
      res.setHeader('Retry-After', String(rl.retryAfterSec))
      res.status(429).json({ error: 'Too many requests', retryAfterSec: rl.retryAfterSec })
      return
    }

    const auth = await authorizeAdminRequest(req.headers, { requireCsrf: false })
    if (!auth.ok) {
      await recordSecurityEvent('unauthorized_access', 'medium', 'Unauthorized read on /api/security', ip)
      res.status(auth.status).json({ error: auth.reason || 'unauthorized' })
      return
    }

    const report = await buildSecurityPostureReport(req.headers)
    res.status(200).json({ report })
    return
  }

  if (req.method === 'POST') {
    const rl = await checkRateLimit(`sec-post:${ip}`, 15, 60_000)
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

    let body: unknown
    try {
      body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    } catch {
      res.status(400).json({ error: 'invalid JSON payload' })
      return
    }
    const obj = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
    const action = obj.action

    if (action === 'revoke_sessions') {
      const nextVersion = await bumpSessionVersion()
      await recordSecurityEvent(
        'sessions_revoked',
        'medium',
        `Admin globally revoked all prior sessions (v${nextVersion})`,
        ip
      )
      res.setHeader('Set-Cookie', [
        buildSessionCookieHeader('', secure, 0, crossSite),
        buildCsrfCookieHeader('', secure, 0, crossSite),
        buildReauthCookieHeader('', secure, 0, crossSite),
      ])
      res.status(200).json({ ok: true, sessionVersion: nextVersion })
      return
    }

    if (action === 'clear_events') {
      await clearSecurityEvents()
      await recordSecurityEvent('security_events_cleared', 'info', 'Admin cleared security audit event log', ip)
      res.status(200).json({ ok: true })
      return
    }

    res.status(400).json({ error: 'Unknown security action' })
    return
  }

  res.status(405).json({ error: 'method not allowed' })
}
