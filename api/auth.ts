import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  authorizeAdminRequest,
  buildCsrfCookieHeader,
  buildReauthCookieHeader,
  buildSessionCookieHeader,
  getSessionSecret,
  IDLE_TIMEOUT_SECONDS,
  isHttpsRequest,
  parseCookies,
  REAUTH_TTL_SECONDS,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  signReauthToken,
  signSessionValue,
  verifyAdminCredentials,
  verifyPasswordOnly,
  verifySessionCookieValue,
} from './_lib/auth.js'
import {
  bumpSessionVersion,
  checkRateLimit,
  clearLoginFailures,
  getClientIp,
  getLoginLockout,
  getSessionVersion,
  isTotpConfigured,
  readHeaderValue,
  recordFailedLogin,
  recordSecurityEvent,
  verifySameOriginRequest,
  verifyTotpCode,
} from './_lib/security.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const secure = isHttpsRequest(req.headers)
  const ip = getClientIp(req.headers, req.socket?.remoteAddress)
  res.setHeader('cache-control', 'no-store')
  res.setHeader('x-content-type-options', 'nosniff')

  switch (req.method) {
    case 'GET': {
      const mfaEnabled = isTotpConfigured()
      const secret = getSessionSecret()
      if (!secret) {
        res.status(200).json({ authenticated: false, mfaEnabled })
        return
      }
      const cookies = parseCookies(readHeaderValue(req.headers, 'cookie'))
      const minVer = await getSessionVersion()
      const session = verifySessionCookieValue(cookies[SESSION_COOKIE] || '', secret, minVer)
      if (!session) {
        res.status(200).json({ authenticated: false, mfaEnabled })
        return
      }

      // Slide idle timeout cleanly while preserving original max expiry and CSRF token
      const refreshed = signSessionValue(secret, {
        originalExpMs: session.exp,
        idleSeconds: IDLE_TIMEOUT_SECONDS,
        sessionVersion: session.ver,
        csrfToken: session.csrf,
      })
      const remainSec = Math.max(60, Math.floor((session.exp - Date.now()) / 1000))
      res.setHeader('Set-Cookie', [
        buildSessionCookieHeader(refreshed.cookieValue, secure, remainSec),
        buildCsrfCookieHeader(refreshed.payload.csrf, secure, remainSec),
      ])
      res.status(200).json({
        authenticated: true,
        mfaEnabled,
        csrfToken: refreshed.payload.csrf,
        expiresAt: refreshed.payload.exp,
        idleExpiresAt: refreshed.payload.idleExp,
      })
      return
    }

    case 'POST': {
      const originCheck = verifySameOriginRequest(req.headers, { requireCsrfToken: false })
      if (!originCheck.ok) {
        await recordSecurityEvent('csrf_blocked', 'high', originCheck.reason || 'Blocked POST /api/auth', ip)
        res.status(403).json({ error: originCheck.reason || 'Cross-origin request denied' })
        return
      }

      const rawStr = typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {})
      if (rawStr.length > 16_384) {
        res.status(413).json({ error: 'Payload too large' })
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
      const action = typeof obj.action === 'string' ? obj.action : 'login'

      // Step-up re-authentication for destructive actions inside active session
      if (action === 'reauth') {
        const auth = await authorizeAdminRequest(req.headers, { requireCsrf: true })
        if (!auth.ok) {
          res.status(auth.status).json({ error: auth.reason || 'unauthorized' })
          return
        }
        const rl = await checkRateLimit(`reauth:${ip}`, 10, 60_000)
        if (!rl.allowed) {
          res.setHeader('Retry-After', String(rl.retryAfterSec))
          res.status(429).json({ error: 'Too many verification attempts', retryAfterSec: rl.retryAfterSec })
          return
        }
        const pass = typeof obj.password === 'string' ? obj.password : ''
        const totp = typeof obj.totp === 'string' ? obj.totp : ''
        if (verifyPasswordOnly(pass) !== 'ok') {
          await recordSecurityEvent('reauth_failed', 'medium', 'Invalid passcode during step-up verification', ip)
          res.status(401).json({ error: 'Invalid passcode' })
          return
        }
        if (isTotpConfigured() && !verifyTotpCode(totp)) {
          await recordSecurityEvent('reauth_failed', 'medium', 'Invalid MFA code during step-up verification', ip)
          res.status(401).json({ error: 'Valid 6-digit authenticator code required', mfaRequired: true })
          return
        }
        const secret = getSessionSecret()
        const reauthToken = signReauthToken(secret, auth.session?.jti)
        res.setHeader('Set-Cookie', buildReauthCookieHeader(reauthToken, secure, REAUTH_TTL_SECONDS))
        await recordSecurityEvent('reauth_success', 'info', 'Admin completed step-up verification', ip)
        res.status(200).json({ ok: true, reauthExpiresInSec: REAUTH_TTL_SECONDS })
        return
      }

      // Per-IP request rate limit + progressive lockout check
      const rl = await checkRateLimit(`auth:${ip}`, 10, 60_000)
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.retryAfterSec))
        await recordSecurityEvent('rate_limited', 'medium', 'Auth endpoint rate limit exceeded', ip)
        res.status(429).json({
          error: `Too many requests. Try again in ${rl.retryAfterSec}s.`,
          retryAfterSec: rl.retryAfterSec,
        })
        return
      }

      const lock = await getLoginLockout(ip)
      if (lock.locked) {
        res.setHeader('Retry-After', String(lock.retryAfterSec))
        await recordSecurityEvent('login_locked', 'high', `Login blocked during lockout (${lock.failures} failures)`, ip)
        res.status(429).json({
          error: `Too many failed attempts. Locked for ${lock.retryAfterSec}s.`,
          retryAfterSec: lock.retryAfterSec,
        })
        return
      }

      const email = typeof obj.email === 'string' ? obj.email : ''
      const password = typeof obj.password === 'string' ? obj.password : ''
      const totp = typeof obj.totp === 'string' ? obj.totp : ''

      const result = verifyAdminCredentials(email, password)
      if (result === 'unconfigured') {
        res.status(503).json({ error: 'Admin authentication is not configured on the server' })
        return
      }
      if (result !== 'ok') {
        const nextLock = await recordFailedLogin(ip)
        await recordSecurityEvent('login_failed', 'medium', `Invalid login credentials attempt #${nextLock.failures}`, ip)
        if (nextLock.locked) {
          res.setHeader('Retry-After', String(nextLock.retryAfterSec))
          res.status(429).json({
            error: `Too many failed attempts. Locked for ${nextLock.retryAfterSec}s.`,
            retryAfterSec: nextLock.retryAfterSec,
          })
          return
        }
        res.status(401).json({ error: 'Invalid credentials' })
        return
      }

      if (isTotpConfigured()) {
        if (!totp.trim()) {
          res.status(401).json({ error: 'Two-factor authentication code required', mfaRequired: true })
          return
        }
        if (!verifyTotpCode(totp)) {
          const nextLock = await recordFailedLogin(ip)
          await recordSecurityEvent('mfa_failed', 'high', `Invalid 6-digit TOTP code attempt #${nextLock.failures}`, ip)
          res.status(401).json({ error: 'Invalid authenticator code', mfaRequired: true })
          return
        }
      }

      const secret = getSessionSecret()
      if (!secret) {
        res.status(503).json({ error: 'Admin session secret is not configured on the server' })
        return
      }

      await clearLoginFailures(ip)
      const sessionVersion = await getSessionVersion()
      const { cookieValue, payload } = signSessionValue(secret, { sessionVersion })

      res.setHeader('Set-Cookie', [
        buildSessionCookieHeader(cookieValue, secure, SESSION_TTL_SECONDS),
        buildCsrfCookieHeader(payload.csrf, secure, SESSION_TTL_SECONDS),
      ])
      await recordSecurityEvent('login_success', 'info', 'Admin signed in successfully', ip)
      res.status(200).json({
        ok: true,
        mfaEnabled: isTotpConfigured(),
        csrfToken: payload.csrf,
        expiresAt: payload.exp,
        idleExpiresAt: payload.idleExp,
      })
      return
    }

    case 'DELETE': {
      const originCheck = verifySameOriginRequest(req.headers, { requireCsrfToken: false })
      if (!originCheck.ok) {
        res.status(403).json({ error: originCheck.reason || 'Cross-origin logout denied' })
        return
      }
      const rawUrl = req.url || ''
      const revokeAll = rawUrl.includes('scope=all')
      if (revokeAll) {
        const auth = await authorizeAdminRequest(req.headers, { requireCsrf: true })
        if (!auth.ok) {
          res.status(auth.status).json({ error: auth.reason || 'unauthorized' })
          return
        }
        await bumpSessionVersion()
        await recordSecurityEvent('sessions_revoked', 'medium', 'All active admin sessions globally revoked', ip)
      } else {
        await recordSecurityEvent('logout', 'info', 'Admin signed out', ip)
      }

      res.setHeader('Set-Cookie', [
        buildSessionCookieHeader('', secure, 0),
        buildCsrfCookieHeader('', secure, 0),
        buildReauthCookieHeader('', secure, 0),
      ])
      res.status(200).json({ ok: true, revokedAll: revokeAll })
      return
    }

    default:
      res.status(405).json({ error: 'method not allowed' })
  }
}
