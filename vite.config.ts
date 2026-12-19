import { defineConfig, type Connect, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import type { IncomingMessage, OutgoingHttpHeaders, ServerResponse } from 'node:http'
import {
  authorizeAdminRequest,
  buildCsrfCookieHeader,
  buildReauthCookieHeader,
  buildSessionCookieHeader,
  extractRequestSessionToken,
  getSessionSecret,
  IDLE_TIMEOUT_SECONDS,
  isHttpsRequest,
  REAUTH_TTL_SECONDS,
  SESSION_TTL_SECONDS,
  signReauthToken,
  signSessionValue,
  verifyAdminCredentials,
  verifyPasswordOnly,
  verifySessionCookieValue,
} from './api/_lib/auth'
import { validateAndSanitizeContent } from './api/_lib/contentSchema'
import {
  applyCorsAndPreflight,
  bumpSessionVersion,
  checkRateLimit,
  clearLoginFailures,
  clearSecurityEvents,
  getClientIp,
  getLoginLockout,
  getSessionVersion,
  hasDangerousPrototypeKey,
  isAllowlistedCrossOrigin,
  isTotpConfigured,
  recordFailedLogin,
  recordSecurityEvent,
  stripDangerousKeys,
  verifySameOriginRequest,
  verifyTotpAgainstSecret,
  verifyTotpCode,
} from './api/_lib/security'
import {
  createScryptPasswordHash,
  generateDraftSecuritySecrets,
  writeLocalEnvOverrides,
} from './api/_lib/localEnvSetup'
import { buildSecurityPostureReport } from './api/_lib/securityPosture'
import {
  cloneThemeConfig,
  DEFAULT_THEME,
  sanitizeThemeConfig,
  validateThemeStrict,
  type PersistedThemeRecord,
} from './api/_lib/themeSchema'

const CONTENT_SECURITY_POLICY =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; connect-src 'self' https://formspree.io; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://formspree.io; object-src 'none'"

class PayloadTooLargeError extends Error {
  constructor() {
    super('payload too large')
  }
}

function readJsonBody(req: IncomingMessage, maxBytes = 4_718_592): Promise<unknown> {
  return new Promise((resolve, reject) => {
    let bytes = 0
    const chunks: Buffer[] = []
    let aborted = false
    req.on('data', (chunk: string | Buffer) => {
      if (aborted) return
      const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk
      bytes += buf.length
      if (bytes > maxBytes) {
        aborted = true
        reject(new PayloadTooLargeError())
        return
      }
      chunks.push(buf)
    })
    req.on('end', () => {
      if (aborted) return
      const raw = Buffer.concat(chunks).toString('utf8')
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
  })
}

function attachSecurityHeaders(res: ServerResponse): void {
  res.setHeader('x-content-type-options', 'nosniff')
  res.setHeader('x-frame-options', 'DENY')
  res.setHeader('referrer-policy', 'strict-origin-when-cross-origin')
  res.setHeader('permissions-policy', 'camera=(), microphone=(), geolocation=()')
  res.setHeader('cross-origin-opener-policy', 'same-origin')
  res.setHeader('x-dns-prefetch-control', 'off')
  res.setHeader('content-security-policy', CONTENT_SECURITY_POLICY)
}

// Dev/preview stand-in for the Vercel functions `api/auth.ts`, `api/content.ts`, and `api/theme.ts`.
function contentApiPlugin(): Plugin {
  const file = path.resolve(process.cwd(), 'local-sync', 'content.json')
  const themeFile = path.resolve(process.cwd(), 'local-sync', 'theme.json')
  let cachedPayload: string | null = null
  let cachedPayloadGz: Buffer | null = null
  let cachedPayloadBr: Buffer | null = null
  let cachedThemeRecord: PersistedThemeRecord | null | undefined
  let cachedPublicThemeJson: string | null = null
  let cachedPublicThemeGz: Buffer | null = null
  let cachedPublicThemeBr: Buffer | null = null

  const invalidateContentCache = () => {
    cachedPayload = null
    cachedPayloadGz = null
    cachedPayloadBr = null
  }

  const invalidateThemeCache = () => {
    cachedThemeRecord = undefined
    cachedPublicThemeJson = null
    cachedPublicThemeGz = null
    cachedPublicThemeBr = null
  }

  const readCachedResponse = (): string => {
    if (cachedPayload !== null) return cachedPayload
    let content: unknown = null
    try {
      if (fs.existsSync(file)) content = JSON.parse(fs.readFileSync(file, 'utf8'))
    } catch {
      // corrupt file: treat as empty, same as prod KV miss
    }
    cachedPayload = JSON.stringify({ content })
    return cachedPayload
  }

  const sendPrecompressedJson = (
    req: IncomingMessage,
    res: ServerResponse,
    rawStr: string,
    getGz: () => Buffer,
    getBr: () => Buffer
  ) => {
    const accept = String(req.headers['accept-encoding'] || '')
    res.statusCode = 200
    res.setHeader('vary', 'Accept-Encoding')
    if (accept.includes('br')) {
      const br = getBr()
      res.setHeader('content-encoding', 'br')
      res.setHeader('content-length', br.length)
      res.end(br)
      return
    }
    if (accept.includes('gzip')) {
      const gz = getGz()
      res.setHeader('content-encoding', 'gzip')
      res.setHeader('content-length', gz.length)
      res.end(gz)
      return
    }
    const rawBuf = Buffer.from(rawStr, 'utf8')
    res.setHeader('content-length', rawBuf.length)
    res.end(rawBuf)
  }

  const readCachedThemeRecord = (): PersistedThemeRecord | null => {
    if (cachedThemeRecord !== undefined) return cachedThemeRecord
    let parsed: PersistedThemeRecord | null = null
    try {
      if (fs.existsSync(themeFile)) {
        const raw = JSON.parse(fs.readFileSync(themeFile, 'utf8')) as Record<string, unknown>
        if (raw && typeof raw === 'object' && raw.published) {
          const published = sanitizeThemeConfig(raw.published, DEFAULT_THEME)
          const draft = raw.draft ? sanitizeThemeConfig(raw.draft, published) : null
          const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString()
          parsed = { published, draft, updatedAt }
        }
      }
    } catch {
      parsed = null
    }
    cachedThemeRecord = parsed
    return parsed
  }

  const attachAuthAndContentMiddleware = (middlewares: Connect.Server) => {
    middlewares.use((_req, res, next) => {
      attachSecurityHeaders(res)
      next()
    })

    middlewares.use('/api/auth', async (req, res) => {
      if (applyCorsAndPreflight(req.method, req.headers, res)) return
      res.setHeader('content-type', 'application/json')
      res.setHeader('cache-control', 'no-store')
      const secure = isHttpsRequest(req.headers)
      const crossSite = isAllowlistedCrossOrigin(req.headers).crossOrigin
      const ip = getClientIp(req.headers, req.socket?.remoteAddress)
      const reply = (code: number, body: unknown) => {
        res.statusCode = code
        res.end(JSON.stringify(body))
      }

      if (req.method === 'GET') {
        const mfaEnabled = isTotpConfigured()
        const secret = getSessionSecret()
        if (!secret) {
          reply(200, { authenticated: false, mfaEnabled })
          return
        }
        const token = extractRequestSessionToken(req.headers)
        const minVer = await getSessionVersion()
        const session = verifySessionCookieValue(token, secret, minVer)
        if (!session) {
          reply(200, { authenticated: false, mfaEnabled })
          return
        }
        const refreshed = signSessionValue(secret, {
          originalExpMs: session.exp,
          idleSeconds: IDLE_TIMEOUT_SECONDS,
          sessionVersion: session.ver,
          csrfToken: session.csrf,
        })
        const remainSec = Math.max(60, Math.floor((session.exp - Date.now()) / 1000))
        res.setHeader('Set-Cookie', [
          buildSessionCookieHeader(refreshed.cookieValue, secure, remainSec, crossSite),
          buildCsrfCookieHeader(refreshed.payload.csrf, secure, remainSec, crossSite),
        ])
        reply(200, {
          authenticated: true,
          mfaEnabled,
          csrfToken: refreshed.payload.csrf,
          ...(crossSite ? { sessionToken: refreshed.cookieValue } : {}),
          expiresAt: refreshed.payload.exp,
          idleExpiresAt: refreshed.payload.idleExp,
        })
        return
      }

      if (req.method === 'DELETE') {
        const originCheck = verifySameOriginRequest(req.headers, { requireCsrfToken: false })
        if (!originCheck.ok) {
          reply(403, { error: originCheck.reason || 'Cross-origin request denied' })
          return
        }
        const revokeAll = (req.url || '').includes('scope=all')
        if (revokeAll) {
          const auth = await authorizeAdminRequest(req.headers, { requireCsrf: true })
          if (!auth.ok) {
            reply(auth.status, { error: auth.reason || 'unauthorized' })
            return
          }
          await bumpSessionVersion()
          await recordSecurityEvent('sessions_revoked', 'medium', 'All active admin sessions globally revoked', ip)
        } else {
          await recordSecurityEvent('logout', 'info', 'Admin signed out', ip)
        }
        res.setHeader('Set-Cookie', [
          buildSessionCookieHeader('', secure, 0, crossSite),
          buildCsrfCookieHeader('', secure, 0, crossSite),
          buildReauthCookieHeader('', secure, 0, crossSite),
        ])
        reply(200, { ok: true, revokedAll: revokeAll })
        return
      }

      if (req.method === 'POST') {
        const originCheck = verifySameOriginRequest(req.headers, { requireCsrfToken: false })
        if (!originCheck.ok) {
          await recordSecurityEvent('csrf_blocked', 'high', originCheck.reason || 'Blocked POST /api/auth', ip)
          reply(403, { error: originCheck.reason || 'Cross-origin request denied' })
          return
        }

        let body: unknown
        try {
          body = await readJsonBody(req, 16_384)
        } catch (err) {
          reply(err instanceof PayloadTooLargeError ? 413 : 400, {
            error: err instanceof PayloadTooLargeError ? 'Payload too large' : 'invalid JSON payload',
          })
          return
        }
        const obj = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
        const action = typeof obj.action === 'string' ? obj.action : 'login'

        if (action === 'reauth') {
          const auth = await authorizeAdminRequest(req.headers, { requireCsrf: true })
          if (!auth.ok) {
            reply(auth.status, { error: auth.reason || 'unauthorized' })
            return
          }
          const rl = await checkRateLimit(`reauth:${ip}`, 10, 60_000)
          if (!rl.allowed) {
            res.setHeader('Retry-After', String(rl.retryAfterSec))
            reply(429, { error: 'Too many verification attempts', retryAfterSec: rl.retryAfterSec })
            return
          }
          const pass = typeof obj.password === 'string' ? obj.password : ''
          const totp = typeof obj.totp === 'string' ? obj.totp : ''
          if (verifyPasswordOnly(pass) !== 'ok') {
            await recordSecurityEvent('reauth_failed', 'medium', 'Invalid passcode during step-up verification', ip)
            reply(401, { error: 'Invalid passcode' })
            return
          }
          if (isTotpConfigured() && !verifyTotpCode(totp)) {
            await recordSecurityEvent('reauth_failed', 'medium', 'Invalid MFA code during step-up verification', ip)
            reply(401, { error: 'Valid 6-digit authenticator code required', mfaRequired: true })
            return
          }
          const secret = getSessionSecret()
          const reauthToken = signReauthToken(secret, auth.session?.jti)
          res.setHeader('Set-Cookie', buildReauthCookieHeader(reauthToken, secure, REAUTH_TTL_SECONDS, crossSite))
          await recordSecurityEvent('reauth_success', 'info', 'Admin completed step-up verification', ip)
          reply(200, {
            ok: true,
            reauthExpiresInSec: REAUTH_TTL_SECONDS,
            ...(crossSite ? { reauthToken } : {}),
          })
          return
        }

        const rl = await checkRateLimit(`auth:${ip}`, 10, 60_000)
        if (!rl.allowed) {
          res.setHeader('Retry-After', String(rl.retryAfterSec))
          await recordSecurityEvent('rate_limited', 'medium', 'Auth endpoint rate limit exceeded', ip)
          reply(429, {
            error: `Too many requests. Try again in ${rl.retryAfterSec}s.`,
            retryAfterSec: rl.retryAfterSec,
          })
          return
        }

        const lock = await getLoginLockout(ip)
        if (lock.locked) {
          res.setHeader('Retry-After', String(lock.retryAfterSec))
          await recordSecurityEvent('login_locked', 'high', `Login blocked during lockout (${lock.failures} failures)`, ip)
          reply(429, {
            error: `Too many failed attempts. Locked for ${lock.retryAfterSec}s.`,
            retryAfterSec: lock.retryAfterSec,
          })
          return
        }

        const email = typeof obj.email === 'string' ? obj.email : ''
        const password = typeof obj.password === 'string' ? obj.password : ''
        const totp = typeof obj.totp === 'string' ? obj.totp : ''
        const check = verifyAdminCredentials(email, password)
        if (check === 'unconfigured') {
          reply(503, { error: 'Admin authentication is not configured' })
          return
        }
        if (check !== 'ok') {
          const nextLock = await recordFailedLogin(ip)
          await recordSecurityEvent('login_failed', 'medium', `Invalid login credentials attempt #${nextLock.failures}`, ip)
          if (nextLock.locked) {
            res.setHeader('Retry-After', String(nextLock.retryAfterSec))
            reply(429, {
              error: `Too many failed attempts. Locked for ${nextLock.retryAfterSec}s.`,
              retryAfterSec: nextLock.retryAfterSec,
            })
            return
          }
          reply(401, { error: 'Invalid credentials' })
          return
        }

        if (isTotpConfigured()) {
          if (!totp.trim()) {
            reply(401, { error: 'Two-factor authentication code required', mfaRequired: true })
            return
          }
          if (!verifyTotpCode(totp)) {
            const nextLock = await recordFailedLogin(ip)
            await recordSecurityEvent('mfa_failed', 'high', `Invalid 6-digit TOTP code attempt #${nextLock.failures}`, ip)
            reply(401, { error: 'Invalid authenticator code', mfaRequired: true })
            return
          }
        }

        const secret = getSessionSecret()
        await clearLoginFailures(ip)
        const sessionVersion = await getSessionVersion()
        const { cookieValue, payload } = signSessionValue(secret, { sessionVersion })
        res.setHeader('Set-Cookie', [
          buildSessionCookieHeader(cookieValue, secure, SESSION_TTL_SECONDS, crossSite),
          buildCsrfCookieHeader(payload.csrf, secure, SESSION_TTL_SECONDS, crossSite),
        ])
        await recordSecurityEvent('login_success', 'info', 'Admin signed in successfully', ip)
        reply(200, {
          ok: true,
          mfaEnabled: isTotpConfigured(),
          csrfToken: payload.csrf,
          ...(crossSite ? { sessionToken: cookieValue } : {}),
          expiresAt: payload.exp,
          idleExpiresAt: payload.idleExp,
        })
        return
      }
      reply(405, { error: 'method not allowed' })
    })

    middlewares.use('/api/security', async (req, res) => {
      if (applyCorsAndPreflight(req.method, req.headers, res)) return
      res.setHeader('content-type', 'application/json')
      res.setHeader('cache-control', 'no-store')
      const ip = getClientIp(req.headers, req.socket?.remoteAddress)
      const secure = isHttpsRequest(req.headers)
      const crossSite = isAllowlistedCrossOrigin(req.headers).crossOrigin
      const reply = (code: number, body: unknown) => {
        res.statusCode = code
        res.end(JSON.stringify(body))
      }

      if (req.method === 'GET') {
        const rl = await checkRateLimit(`sec-get:${ip}`, 30, 60_000)
        if (!rl.allowed) {
          res.setHeader('Retry-After', String(rl.retryAfterSec))
          reply(429, { error: 'Too many requests', retryAfterSec: rl.retryAfterSec })
          return
        }
        const auth = await authorizeAdminRequest(req.headers, { requireCsrf: false })
        if (!auth.ok) {
          await recordSecurityEvent('unauthorized_access', 'medium', 'Unauthorized read on /api/security', ip)
          reply(auth.status, { error: auth.reason || 'unauthorized' })
          return
        }
        const report = await buildSecurityPostureReport(req.headers)
        reply(200, { report })
        return
      }

      if (req.method === 'POST') {
        const rl = await checkRateLimit(`sec-post:${ip}`, 15, 60_000)
        if (!rl.allowed) {
          res.setHeader('Retry-After', String(rl.retryAfterSec))
          reply(429, { error: 'Too many requests', retryAfterSec: rl.retryAfterSec })
          return
        }
        const auth = await authorizeAdminRequest(req.headers, { requireCsrf: true, requireReauth: true })
        if (!auth.ok) {
          reply(auth.status, {
            error: auth.reason || 'unauthorized',
            reauthRequired: auth.status === 428 || undefined,
          })
          return
        }
        let body: unknown
        try {
          body = await readJsonBody(req, 16_384)
        } catch (err) {
          reply(err instanceof PayloadTooLargeError ? 413 : 400, { error: 'invalid JSON payload' })
          return
        }
        const obj = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
        if (obj.action === 'revoke_sessions') {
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
          reply(200, { ok: true, sessionVersion: nextVersion })
          return
        }
        if (obj.action === 'preview_setup_keys') {
          const generated = generateDraftSecuritySecrets()
          reply(200, { ok: true, ...generated })
          return
        }
        if (obj.action === 'apply_local_env') {
          if (process.env.VERCEL) {
            reply(400, { error: 'Direct .env writes are disabled inside serverless production.' })
            return
          }
          const newPass = typeof obj.newPassword === 'string' ? obj.newPassword.trim() : ''
          const sessionSecret = typeof obj.sessionSecret === 'string' ? obj.sessionSecret.trim() : ''
          const enableTotp = Boolean(obj.enableTotp)
          const totpSecret = typeof obj.totpSecret === 'string' ? obj.totpSecret.trim() : ''
          const testTotp = typeof obj.testTotp === 'string' ? obj.testTotp.trim() : ''
          const adminEmail =
            typeof obj.email === 'string' && obj.email.trim()
              ? obj.email.trim().toLowerCase()
              : (process.env.ADMIN_EMAIL || 'yash.apar@aecc.ac.in').trim().toLowerCase()

          if (newPass.length < 6 || newPass.length > 20) {
            reply(400, { error: 'New admin passcode must be 6 to 20 characters long.' })
            return
          }
          if (!/^[a-fA-F0-9]{64,}$/.test(sessionSecret)) {
            reply(400, { error: 'Invalid session signing secret format.' })
            return
          }
          if (enableTotp && !verifyTotpAgainstSecret(testTotp, totpSecret)) {
            reply(400, { error: 'Enter the current 6-digit code from your authenticator app to confirm 2FA setup.' })
            return
          }

          const passwordHash = createScryptPasswordHash(newPass)
          const updates: Record<string, string> = {
            ADMIN_EMAIL: adminEmail,
            ADMIN_PASSWORD_HASH: passwordHash,
            ADMIN_SESSION_SECRET: sessionSecret,
          }
          if (enableTotp) {
            updates.ADMIN_TOTP_SECRET = totpSecret
          }

          writeLocalEnvOverrides(updates)
          const sessionVersion = await getSessionVersion()
          const refreshed = signSessionValue(getSessionSecret(), { sessionVersion })
          res.setHeader('Set-Cookie', [
            buildSessionCookieHeader(refreshed.cookieValue, secure, SESSION_TTL_SECONDS),
            buildCsrfCookieHeader(refreshed.payload.csrf, secure, SESSION_TTL_SECONDS),
          ])
          await recordSecurityEvent(
            'content_updated',
            'info',
            `Hardened local credentials saved to .env.local (scrypt hash, session secret${enableTotp ? ', TOTP 2FA' : ''})`,
            ip
          )
          const report = await buildSecurityPostureReport(req.headers)
          reply(200, { ok: true, csrfToken: refreshed.payload.csrf, report })
          return
        }
        if (obj.action === 'clear_events') {
          await clearSecurityEvents()
          await recordSecurityEvent('security_events_cleared', 'info', 'Admin cleared security audit event log', ip)
          reply(200, { ok: true })
          return
        }
        reply(400, { error: 'Unknown security action' })
        return
      }

      reply(405, { error: 'method not allowed' })
    })

    middlewares.use('/api/content', async (req, res) => {
      if (applyCorsAndPreflight(req.method, req.headers, res, { publicGet: true })) return
      res.setHeader('content-type', 'application/json')
      const ip = getClientIp(req.headers, req.socket?.remoteAddress)
      const reply = (code: number, body: unknown) => {
        res.statusCode = code
        res.end(JSON.stringify(body))
      }
      if (req.method === 'GET') {
        res.setHeader('cache-control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=300')
        const rawStr = readCachedResponse()
        sendPrecompressedJson(
          req,
          res,
          rawStr,
          () => (cachedPayloadGz ??= zlib.gzipSync(Buffer.from(rawStr, 'utf8'), { level: 6 })),
          () => (cachedPayloadBr ??= zlib.brotliCompressSync(Buffer.from(rawStr, 'utf8')))
        )
        return
      }

      res.setHeader('cache-control', 'no-store')
      const rl = await checkRateLimit(`content-mut:${ip}`, 40, 60_000)
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.retryAfterSec))
        await recordSecurityEvent('rate_limited', 'medium', 'Rate limit hit on /api/content mutation', ip)
        reply(429, { error: 'Too many requests', retryAfterSec: rl.retryAfterSec })
        return
      }

      const auth = await authorizeAdminRequest(req.headers, {
        requireCsrf: true,
        requireReauth: req.method === 'DELETE',
      })
      if (!auth.ok) {
        const evtType = auth.status === 403 ? 'csrf_blocked' : 'unauthorized_access'
        await recordSecurityEvent(evtType, 'high', `Blocked ${req.method} /api/content (${auth.status})`, ip)
        reply(auth.status, {
          error: auth.reason || 'unauthorized',
          reauthRequired: auth.status === 428 || undefined,
        })
        return
      }

      if (req.method === 'PUT') {
        let data: unknown
        try {
          data = await readJsonBody(req, 4_718_592)
        } catch (err) {
          reply(err instanceof PayloadTooLargeError ? 413 : 400, {
            error: err instanceof PayloadTooLargeError ? 'Content payload exceeds 4.5 MB limit' : 'invalid payload',
          })
          return
        }
        const validation = validateAndSanitizeContent(data)
        if (!validation.ok) {
          await recordSecurityEvent('validation_rejected', 'medium', `Rejected /api/content: ${validation.error}`, ip)
          reply(400, { error: validation.error })
          return
        }
        fs.mkdirSync(path.dirname(file), { recursive: true })
        fs.writeFileSync(file, JSON.stringify(validation.value), 'utf8')
        invalidateContentCache()
        cachedPayload = JSON.stringify({ content: validation.value })
        await recordSecurityEvent('content_updated', 'info', 'Portfolio content saved locally', ip)
        reply(200, { ok: true })
        return
      }
      if (req.method === 'DELETE') {
        try {
          fs.rmSync(file, { force: true })
        } catch {
          // file may not exist
        }
        invalidateContentCache()
        cachedPayload = JSON.stringify({ content: null })
        await recordSecurityEvent('content_reset', 'medium', 'Portfolio content override reset to defaults', ip)
        reply(200, { ok: true })
        return
      }
      reply(405, { error: 'method not allowed' })
    })

    middlewares.use('/api/theme', async (req, res) => {
      const queryIdx = (req.url || '').indexOf('?')
      const queryStr = queryIdx >= 0 ? (req.url || '').slice(queryIdx + 1) : ''
      const params = new URLSearchParams(queryStr)
      const wantsAdmin = params.get('scope') === 'admin'
      if (applyCorsAndPreflight(req.method, req.headers, res, { publicGet: !wantsAdmin })) return
      res.setHeader('content-type', 'application/json')
      const ip = getClientIp(req.headers, req.socket?.remoteAddress)
      const reply = (code: number, body: unknown) => {
        res.statusCode = code
        res.end(JSON.stringify(body))
      }

      if (req.method === 'GET') {
        if (wantsAdmin) {
          const auth = await authorizeAdminRequest(req.headers, { requireCsrf: false })
          if (!auth.ok) {
            await recordSecurityEvent('unauthorized_access', 'medium', 'Blocked admin theme GET', ip)
            reply(auth.status, { error: auth.reason || 'unauthorized' })
            return
          }
          res.setHeader('cache-control', 'no-store')
          reply(200, { record: readCachedThemeRecord() })
          return
        }
        const record = readCachedThemeRecord()
        res.setHeader('cache-control', 'public, max-age=0, s-maxage=30, stale-while-revalidate=300')
        const rawStr =
          cachedPublicThemeJson ??
          (cachedPublicThemeJson = JSON.stringify({
            published: record ? record.published : null,
            updatedAt: record ? record.updatedAt : null,
          }))
        sendPrecompressedJson(
          req,
          res,
          rawStr,
          () => (cachedPublicThemeGz ??= zlib.gzipSync(Buffer.from(rawStr, 'utf8'), { level: 6 })),
          () => (cachedPublicThemeBr ??= zlib.brotliCompressSync(Buffer.from(rawStr, 'utf8')))
        )
        return
      }

      res.setHeader('cache-control', 'no-store')
      const rl = await checkRateLimit(`theme-mut:${ip}`, 40, 60_000)
      if (!rl.allowed) {
        res.setHeader('Retry-After', String(rl.retryAfterSec))
        reply(429, { error: 'Too many requests', retryAfterSec: rl.retryAfterSec })
        return
      }

      const auth = await authorizeAdminRequest(req.headers, {
        requireCsrf: true,
        requireReauth: req.method === 'DELETE',
      })
      if (!auth.ok) {
        const evtType = auth.status === 403 ? 'csrf_blocked' : 'unauthorized_access'
        await recordSecurityEvent(evtType, 'high', `Blocked ${req.method} /api/theme (${auth.status})`, ip)
        reply(auth.status, {
          error: auth.reason || 'unauthorized',
          reauthRequired: auth.status === 428 || undefined,
        })
        return
      }

      if (req.method === 'PUT') {
        let data: unknown
        try {
          data = await readJsonBody(req, 131_072)
        } catch (err) {
          reply(err instanceof PayloadTooLargeError ? 413 : 400, { error: 'invalid JSON payload' })
          return
        }
        if (hasDangerousPrototypeKey(data)) {
          await recordSecurityEvent('validation_rejected', 'high', 'Blocked prototype key in /api/theme', ip)
          reply(400, { error: 'Forbidden key in payload' })
          return
        }
        const obj = (data && typeof data === 'object' ? stripDangerousKeys(data) : {}) as Record<string, unknown>
        const action = obj.action
        if (action !== 'save_draft' && action !== 'publish' && action !== 'reset') {
          reply(400, { error: 'invalid theme action' })
          return
        }
        const existing = readCachedThemeRecord()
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
            reply(400, { error: check.error })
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

        fs.mkdirSync(path.dirname(themeFile), { recursive: true })
        fs.writeFileSync(themeFile, JSON.stringify(nextRecord), 'utf8')
        invalidateThemeCache()
        cachedThemeRecord = nextRecord
        await recordSecurityEvent(
          action === 'save_draft' ? 'theme_draft' : action === 'reset' ? 'theme_reset' : 'theme_published',
          'info',
          `Theme ${action}: ${nextRecord.published.name}`,
          ip
        )
        reply(200, { ok: true, record: nextRecord })
        return
      }

      if (req.method === 'DELETE') {
        try {
          fs.rmSync(themeFile, { force: true })
        } catch {
          // file may not exist
        }
        invalidateThemeCache()
        cachedThemeRecord = null
        await recordSecurityEvent('theme_reset', 'medium', 'Theme override deleted locally', ip)
        reply(200, { ok: true })
        return
      }

      reply(405, { error: 'method not allowed' })
    })
  }

  const attachPreviewCacheAndCompression = (middlewares: Connect.Server) => {
    const compressibleExt = /\.(html|js|css|json|svg|txt|webmanifest|xml)(\?|$)/i
    interface StaticCacheEntry {
      raw: Buffer
      gz?: Buffer
      br?: Buffer
      contentType?: string
      cacheControl: string
    }
    const staticCache = new Map<string, StaticCacheEntry>()

    middlewares.use((req: IncomingMessage, res: ServerResponse, next: Connect.NextFunction) => {
      const url = (req.url || '/').split('?')[0] || '/'
      if (url.startsWith('/api/') || (req.method !== 'GET' && req.method !== 'HEAD')) {
        next()
        return
      }

      const cacheControl = url.startsWith('/assets/')
        ? 'public, max-age=31536000, immutable'
        : url.startsWith('/images/') || url.startsWith('/files/')
          ? 'public, max-age=2592000, stale-while-revalidate=86400'
          : 'public, max-age=60, stale-while-revalidate=300'

      res.setHeader('cache-control', cacheControl)

      const acceptEncoding = String(req.headers['accept-encoding'] || '')
      const isCompressible = url === '/' || !path.extname(url) || compressibleExt.test(url)

      // Fast RAM hit path: bypass downstream disk/sirv handlers completely
      const cached = staticCache.get(url)
      if (cached) {
        if (cached.contentType) res.setHeader('content-type', cached.contentType)
        if (req.method === 'HEAD') {
          res.setHeader('content-length', cached.raw.length)
          res.statusCode = 200
          res.end()
          return
        }
        if (isCompressible && acceptEncoding.includes('br') && cached.br) {
          res.setHeader('content-encoding', 'br')
          res.setHeader('vary', 'Accept-Encoding')
          res.setHeader('content-length', cached.br.length)
          res.statusCode = 200
          res.end(cached.br)
          return
        }
        if (isCompressible && acceptEncoding.includes('gzip') && cached.gz) {
          res.setHeader('content-encoding', 'gzip')
          res.setHeader('vary', 'Accept-Encoding')
          res.setHeader('content-length', cached.gz.length)
          res.statusCode = 200
          res.end(cached.gz)
          return
        }
        res.setHeader('content-length', cached.raw.length)
        res.statusCode = 200
        res.end(cached.raw)
        return
      }

      if (req.method === 'HEAD') {
        next()
        return
      }

      // Ensure downstream preview middlewares return raw uncompressed bytes once on cache miss
      delete req.headers['accept-encoding']

      const origWrite = res.write.bind(res)
      const origEnd = res.end.bind(res)
      const origWriteHead = res.writeHead.bind(res)
      const chunks: Buffer[] = []
      let pendingStatus: number | undefined
      let pendingHeaders: OutgoingHttpHeaders | undefined

      res.writeHead = ((statusCode: number, reasonOrHeaders?: unknown, maybeHeaders?: unknown) => {
        pendingStatus = statusCode
        const hdrs =
          typeof reasonOrHeaders === 'object' && reasonOrHeaders !== null
            ? reasonOrHeaders
            : typeof maybeHeaders === 'object' && maybeHeaders !== null
              ? maybeHeaders
              : undefined
        if (hdrs) {
          pendingHeaders = { ...(hdrs as OutgoingHttpHeaders) }
          delete pendingHeaders['content-length']
          delete pendingHeaders['Content-Length']
        }
        return res
      }) as typeof res.writeHead

      res.write = ((chunk: unknown, encoding?: unknown) => {
        if (chunk) {
          chunks.push(
            Buffer.isBuffer(chunk)
              ? chunk
              : Buffer.from(String(chunk), typeof encoding === 'string' ? (encoding as BufferEncoding) : 'utf8')
          )
        }
        return true
      }) as typeof res.write

      res.end = ((chunk?: unknown, encodingOrCb?: unknown) => {
        if (chunk && typeof chunk !== 'function') {
          chunks.push(
            Buffer.isBuffer(chunk)
              ? chunk
              : Buffer.from(String(chunk), typeof encodingOrCb === 'string' ? (encodingOrCb as BufferEncoding) : 'utf8')
          )
        }
        const restore = () => {
          res.write = origWrite
          res.end = origEnd
          res.writeHead = origWriteHead
        }
        if (chunks.length === 0) {
          restore()
          if (pendingStatus !== undefined) origWriteHead(pendingStatus, pendingHeaders)
          return origEnd()
        }
        const raw = Buffer.concat(chunks)
        const statusOk = !pendingStatus || (pendingStatus >= 200 && pendingStatus < 300)
        const ctHeader =
          (pendingHeaders?.['content-type'] as string | undefined) ||
          (pendingHeaders?.['Content-Type'] as string | undefined) ||
          (res.getHeader('content-type') as string | undefined)
        const alreadyEncoded = Boolean(
          pendingHeaders?.['content-encoding'] ||
            pendingHeaders?.['Content-Encoding'] ||
            res.getHeader('content-encoding')
        )

        if (!statusOk || raw.length === 0 || alreadyEncoded) {
          restore()
          if (pendingStatus !== undefined) {
            res.setHeader('content-length', raw.length)
            origWriteHead(pendingStatus, pendingHeaders)
          }
          return origEnd(raw)
        }

        const entry: StaticCacheEntry = {
          raw,
          contentType: ctHeader,
          cacheControl,
        }
        if (isCompressible && raw.length >= 512) {
          try {
            entry.gz = zlib.gzipSync(raw, { level: 6 })
            entry.br = zlib.brotliCompressSync(raw)
          } catch {
            // fallback to raw
          }
        }
        if (staticCache.size < 256) {
          staticCache.set(url, entry)
        }

        restore()
        if (entry.br && acceptEncoding.includes('br')) {
          res.setHeader('content-encoding', 'br')
          res.setHeader('vary', 'Accept-Encoding')
          res.setHeader('content-length', entry.br.length)
          if (pendingStatus !== undefined) origWriteHead(pendingStatus, pendingHeaders)
          return origEnd(entry.br)
        }
        if (entry.gz && acceptEncoding.includes('gzip')) {
          res.setHeader('content-encoding', 'gzip')
          res.setHeader('vary', 'Accept-Encoding')
          res.setHeader('content-length', entry.gz.length)
          if (pendingStatus !== undefined) origWriteHead(pendingStatus, pendingHeaders)
          return origEnd(entry.gz)
        }
        res.setHeader('content-length', raw.length)
        if (pendingStatus !== undefined) origWriteHead(pendingStatus, pendingHeaders)
        return origEnd(raw)
      }) as typeof res.end

      next()
    })
  }

  const wrapPrintUrls = (
    server: {
      printUrls: () => void
      resolvedUrls: { local: string[] } | null
      config: { logger: { info: (msg: string) => void } }
    },
    fallbackPort: number
  ) => {
    const origPrintUrls = server.printUrls.bind(server)
    server.printUrls = () => {
      origPrintUrls()
      const localUrl = server.resolvedUrls?.local?.[0] || `http://127.0.0.1:${fallbackPort}/`
      const cleanLocal = localUrl.endsWith('/') ? localUrl : `${localUrl}/`
      server.config.logger.info(`  \x1b[32m➜\x1b[0m  \x1b[1mLive Site:\x1b[0m \x1b[36mhttps://yashapar26.github.io/\x1b[0m`)
      server.config.logger.info(`  \x1b[32m➜\x1b[0m  \x1b[1mAdmin:\x1b[0m     \x1b[36m${cleanLocal}#admin\x1b[0m`)
    }
  }

  return {
    name: 'local-content-api',
    configureServer(server) {
      attachAuthAndContentMiddleware(server.middlewares)
      wrapPrintUrls(server, server.config.server.port || 3000)
    },
    configurePreviewServer(server) {
      attachAuthAndContentMiddleware(server.middlewares)
      attachPreviewCacheAndCompression(server.middlewares)
      wrapPrintUrls(server, server.config.preview.port || 3000)
    },
  }
}

/**
 * Reads `.env*` files literally without dotenv-expand `$`-variable expansion so
 * salted scrypt/pbkdf2 hashes like `scrypt$salt$hash` are never truncated at `$`.
 */
function loadLiteralServerEnv(mode: string, cwd: string): void {
  const candidates = ['.env', '.env.local', `.env.${mode}`, `.env.${mode}.local`]
  const merged = new Map<string, string>()
  for (const name of candidates) {
    const full = path.resolve(cwd, name)
    if (!fs.existsSync(full)) continue
    const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/)
    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith('#')) continue
      const eq = trimmed.indexOf('=')
      if (eq <= 0) continue
      const key = trimmed.slice(0, eq).trim()
      let val = trimmed.slice(eq + 1).trim()
      if ((val.startsWith("'") && val.endsWith("'")) || (val.startsWith('"') && val.endsWith('"'))) {
        val = val.slice(1, -1)
      }
      val = val.replace(/\\\$/g, '$')
      merged.set(key, val)
    }
  }
  for (const [k, v] of merged.entries()) {
    if (process.env[k] === undefined) {
      process.env[k] = v
    }
  }
}

export default defineConfig(({ mode }) => {
  // Load .env / .env.local server variables literally without `$` expansion
  loadLiteralServerEnv(mode, process.cwd())

  return {
    base: '/',
    plugins: [react(), contentApiPlugin()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        '~': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            react: ['react', 'react-dom'],
            motion: ['framer-motion'],
            lucide: ['lucide-react'],
            formspree: ['@formspree/react'],
          },
        },
      },
      chunkSizeWarningLimit: 1000,
      sourcemap: false,
    },
    server: {
      host: process.env.VITE_HOST || '127.0.0.1',
      port: 3000,
      open: true,
      allowedHosts: ['.trycloudflare.com'],
    },
    preview: {
      host: process.env.VITE_HOST || '127.0.0.1',
      port: 3000,
      allowedHosts: ['.trycloudflare.com'],
    },
  }
})
