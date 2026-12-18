import {
  createHash,
  createHmac,
  pbkdf2Sync,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from 'node:crypto'
import {
  constantTimeEqual,
  getSessionVersion,
  readHeaderValue,
  verifySameOriginRequest,
} from './security.js'

export const SESSION_COOKIE = 'portfolio_admin_session'
export const CSRF_COOKIE = 'portfolio_csrf'
export const REAUTH_COOKIE = 'portfolio_admin_reauth'
export const SESSION_TTL_SECONDS = 60 * 60 * 24 // 24h absolute max lifetime
export const IDLE_TIMEOUT_SECONDS = 60 * 60 * 2 // 2h idle timeout
export const REAUTH_TTL_SECONDS = 60 * 5 // 5m step-up confirmation window

const DEFAULT_ADMIN_EMAIL = 'yash.apar@aecc.ac.in'

export function isLocalDevEnv(): boolean {
  return !process.env.VERCEL
}

export function safeEqualString(a: string, b: string): boolean {
  return constantTimeEqual(a, b)
}

export function isPasswordHashConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD_HASH?.trim())
}

export function hasDedicatedSessionSecret(): boolean {
  return Boolean(process.env.ADMIN_SESSION_SECRET?.trim())
}

export function isUsingDefaultLocalFallback(): boolean {
  return false
}

export function getServerAdminToken(): string {
  return process.env.CONTENT_ADMIN_TOKEN?.trim() || ''
}

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() || ''
}

function getAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).trim().toLowerCase()
}

export function getSessionSecret(): string {
  const explicit = process.env.ADMIN_SESSION_SECRET?.trim()
  if (explicit) return explicit
  const material = getServerAdminToken() || process.env.ADMIN_PASSWORD_HASH?.trim() || getAdminPassword()
  if (!material) return ''
  // Domain-separated key derivation so signing secret is never identical to raw token/passcode
  return createHmac('sha256', 'portfolio-session-domain-key-v2').update(material).digest('hex')
}

/**
 * Supports salted PBKDF2 (`pbkdf2$sha256$<iter>$<saltHex>$<hashHex>`)
 * and Node scrypt (`scrypt$<saltHex>$<hashHex>`) stored in `ADMIN_PASSWORD_HASH`.
 */
export function verifyPasswordAgainstHash(password: string, encodedHash: string): boolean {
  const parts = encodedHash.trim().split('$')
  try {
    if (parts[0] === 'pbkdf2' && parts[1] === 'sha256' && parts.length === 5) {
      const iterations = Number(parts[2])
      if (!Number.isFinite(iterations) || iterations < 10_000 || iterations > 2_000_000) return false
      const salt = Buffer.from(parts[3], 'hex')
      const expected = Buffer.from(parts[4], 'hex')
      if (salt.length < 8 || expected.length < 16) return false
      const derived = pbkdf2Sync(password, salt, iterations, expected.length, 'sha256')
      return derived.length === expected.length && timingSafeEqual(derived, expected)
    }
    if (parts[0] === 'scrypt' && parts.length === 3) {
      const salt = Buffer.from(parts[1], 'hex')
      const expected = Buffer.from(parts[2], 'hex')
      if (salt.length < 8 || expected.length < 16) return false
      const derived = scryptSync(password, salt, expected.length)
      return derived.length === expected.length && timingSafeEqual(derived, expected)
    }
  } catch {
    return false
  }
  return false
}

export function verifyPasswordOnly(password: string): 'ok' | 'invalid' | 'unconfigured' {
  const envHash = process.env.ADMIN_PASSWORD_HASH?.trim()
  if (envHash) {
    return verifyPasswordAgainstHash(password, envHash) ? 'ok' : 'invalid'
  }
  const serverPassword = getAdminPassword()
  if (!serverPassword) return 'unconfigured'
  return safeEqualString(password, serverPassword) ? 'ok' : 'invalid'
}

export function verifyAdminCredentials(email: string, password: string): 'ok' | 'invalid' | 'unconfigured' {
  const passResult = verifyPasswordOnly(password)
  if (passResult === 'unconfigured') return 'unconfigured'
  const cleanEmail = email.trim().toLowerCase()
  const emailOk = safeEqualString(cleanEmail, getAdminEmail())
  if (emailOk && passResult === 'ok') return 'ok'
  return 'invalid'
}

export interface SessionPayload {
  v: 2
  iat: number
  exp: number
  idleExp: number
  ver: number
  jti: string
  csrf: string
}

export function signSessionValue(
  secret: string,
  options: {
    ttlSeconds?: number
    idleSeconds?: number
    sessionVersion?: number
    csrfToken?: string
    originalExpMs?: number
  } = {}
): { cookieValue: string; payload: SessionPayload } {
  const now = Date.now()
  const ttl = options.ttlSeconds ?? SESSION_TTL_SECONDS
  const idle = options.idleSeconds ?? IDLE_TIMEOUT_SECONDS
  const maxExp = options.originalExpMs ?? now + ttl * 1000
  const idleExp = Math.min(maxExp, now + idle * 1000)
  const payload: SessionPayload = {
    v: 2,
    iat: now,
    exp: maxExp,
    idleExp,
    ver: options.sessionVersion ?? 1,
    jti: randomBytes(12).toString('hex'),
    csrf: options.csrfToken || randomBytes(24).toString('base64url'),
  }
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const sig = createHmac('sha256', secret).update(encoded).digest('base64url')
  return { cookieValue: `${encoded}.${sig}`, payload }
}

export function signReauthToken(secret: string, jti = 'reauth'): string {
  const exp = Date.now() + REAUTH_TTL_SECONDS * 1000
  const nonce = randomBytes(10).toString('hex')
  const payload = Buffer.from(JSON.stringify({ exp, jti, nonce }), 'utf8').toString('base64url')
  const sig = createHmac('sha256', secret).update(`reauth:${payload}`).digest('base64url')
  return `${payload}.${sig}`
}

export function verifyReauthToken(token: string, secret: string): boolean {
  if (!token || !secret) return false
  const dot = token.indexOf('.')
  if (dot <= 0) return false
  const payload = token.slice(0, dot)
  const sig = token.slice(dot + 1)
  const expected = createHmac('sha256', secret).update(`reauth:${payload}`).digest('base64url')
  if (!safeEqualString(sig, expected)) return false
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { exp?: number }
    return typeof parsed.exp === 'number' && Date.now() < parsed.exp
  } catch {
    return false
  }
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {}
  if (!cookieHeader) return out
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=')
    if (eq === -1) continue
    const k = part.slice(0, eq).trim()
    const v = part.slice(eq + 1).trim()
    if (k) {
      try {
        out[k] = decodeURIComponent(v)
      } catch {
        out[k] = v
      }
    }
  }
  return out
}

export function verifySessionCookieValue(
  cookieVal: string,
  secret: string,
  minVersion = 1
): SessionPayload | null {
  if (!cookieVal || !secret) return null
  const dotIdx = cookieVal.indexOf('.')
  if (dotIdx <= 0) return null
  const encoded = cookieVal.slice(0, dotIdx)
  const sig = cookieVal.slice(dotIdx + 1)
  if (!encoded || !sig) return null

  // Support v2 base64url HMAC and reject legacy/unsigned tokens cleanly
  const expectedSig = createHmac('sha256', secret).update(encoded).digest('base64url')
  const expectedHexLegacy = createHmac('sha256', secret).update(encoded).digest('hex')
  if (!safeEqualString(sig, expectedSig) && !safeEqualString(sig, expectedHexLegacy)) {
    return null
  }

  try {
    const rawJson = Buffer.from(encoded, encoded.includes('{') ? 'utf8' : 'base64url').toString('utf8')
    const parsed = JSON.parse(rawJson) as Partial<SessionPayload>
    const now = Date.now()
    if (typeof parsed.exp !== 'number' || now >= parsed.exp) return null
    if (typeof parsed.idleExp === 'number' && now >= parsed.idleExp) return null
    const ver = typeof parsed.ver === 'number' ? parsed.ver : 1
    if (ver < minVersion) return null
    if (typeof parsed.csrf !== 'string' || !parsed.csrf) return null
    return {
      v: 2,
      iat: typeof parsed.iat === 'number' ? parsed.iat : now,
      exp: parsed.exp,
      idleExp: typeof parsed.idleExp === 'number' ? parsed.idleExp : parsed.exp,
      ver,
      jti: typeof parsed.jti === 'string' ? parsed.jti : 'legacy',
      csrf: parsed.csrf,
    }
  } catch {
    return null
  }
}

export function extractBearerToken(headers: Record<string, string | string[] | undefined>): string {
  const authHeader = readHeaderValue(headers, 'authorization').trim()
  if (!authHeader.toLowerCase().startsWith('bearer ')) return ''
  return authHeader.slice(7).trim()
}

export function extractRequestSessionToken(headers: Record<string, string | string[] | undefined>): string {
  const cookies = parseCookies(readHeaderValue(headers, 'cookie'))
  if (cookies[SESSION_COOKIE]) return cookies[SESSION_COOKIE]
  return extractBearerToken(headers)
}

export function hasValidSessionCookie(
  headers: Record<string, string | string[] | undefined>,
  minVersion = 1
): boolean {
  const secret = getSessionSecret()
  if (!secret) return false
  const token = extractRequestSessionToken(headers)
  return verifySessionCookieValue(token, secret, minVersion) !== null
}

export function hasValidReauthCookie(headers: Record<string, string | string[] | undefined>): boolean {
  const secret = getSessionSecret()
  if (!secret) return false
  const cookies = parseCookies(readHeaderValue(headers, 'cookie'))
  const headerToken = readHeaderValue(headers, 'x-reauth-token').trim()
  const cookieToken = cookies[REAUTH_COOKIE] || ''
  return verifyReauthToken(headerToken || cookieToken, secret)
}

export function isAuthorizedRequest(headers: Record<string, string | string[] | undefined>): {
  ok: boolean
  configured: boolean
  method?: 'token' | 'session'
  session?: SessionPayload
} {
  const serverToken = getServerAdminToken()
  const sessionSecret = getSessionSecret()
  if (!serverToken && !sessionSecret) {
    return { ok: false, configured: false }
  }
  const givenToken = readHeaderValue(headers, 'x-admin-token').trim()
  if (givenToken && serverToken && safeEqualString(givenToken, serverToken)) {
    return { ok: true, configured: true, method: 'token' }
  }
  const cookies = parseCookies(readHeaderValue(headers, 'cookie'))
  const session = verifySessionCookieValue(cookies[SESSION_COOKIE] || '', sessionSecret, 1)
  if (session) {
    return { ok: true, configured: true, method: 'session', session }
  }
  return { ok: false, configured: true }
}

export async function authorizeAdminRequest(
  headers: Record<string, string | string[] | undefined>,
  options: { requireCsrf?: boolean; requireReauth?: boolean } = {}
): Promise<{
  ok: boolean
  status: 200 | 401 | 403 | 428 | 503
  reason?: string
  method?: 'token' | 'session'
  session?: SessionPayload
}> {
  const serverToken = getServerAdminToken()
  const sessionSecret = getSessionSecret()
  if (!serverToken && !sessionSecret) {
    return { ok: false, status: 503, reason: 'Admin authentication is not configured' }
  }

  const givenToken = readHeaderValue(headers, 'x-admin-token').trim()
  const currentVersion = await getSessionVersion()

  if (givenToken && serverToken && safeEqualString(givenToken, serverToken)) {
    const originCheck = verifySameOriginRequest(headers, { requireCsrfToken: false })
    if (!originCheck.ok) {
      return { ok: false, status: 403, reason: originCheck.reason }
    }
    return { ok: true, status: 200, method: 'token' }
  }

  const token = extractRequestSessionToken(headers)
  const session = verifySessionCookieValue(token, sessionSecret, currentVersion)
  if (!session) {
    return { ok: false, status: 401, reason: 'Invalid or expired admin session' }
  }

  if (options.requireCsrf) {
    const originCheck = verifySameOriginRequest(headers, {
      requireCsrfToken: true,
      expectedCsrfToken: session.csrf,
    })
    if (!originCheck.ok) {
      return { ok: false, status: 403, reason: originCheck.reason }
    }
  }

  if (options.requireReauth && !hasValidReauthCookie(headers)) {
    return { ok: false, status: 428, reason: 'Recent re-authentication required for sensitive operation' }
  }

  return { ok: true, status: 200, method: 'session', session }
}

export function isHttpsRequest(headers: Record<string, string | string[] | undefined>): boolean {
  const proto = readHeaderValue(headers, 'x-forwarded-proto')
  return proto === 'https' || Boolean(process.env.VERCEL)
}

export function buildSessionCookieHeader(
  value: string,
  secure: boolean,
  maxAgeSeconds: number,
  crossSite = false
): string {
  const sameSite = crossSite && secure ? 'SameSite=None' : 'SameSite=Lax'
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    sameSite,
    `Max-Age=${maxAgeSeconds}`,
  ]
  if (secure) parts.push('Secure')
  return parts.join('; ')
}

export function buildCsrfCookieHeader(
  value: string,
  secure: boolean,
  maxAgeSeconds: number,
  crossSite = false
): string {
  const sameSite = crossSite && secure ? 'SameSite=None' : 'SameSite=Lax'
  const parts = [
    `${CSRF_COOKIE}=${encodeURIComponent(value)}`,
    'Path=/',
    sameSite,
    `Max-Age=${maxAgeSeconds}`,
  ]
  if (secure) parts.push('Secure')
  return parts.join('; ')
}

export function buildReauthCookieHeader(
  value: string,
  secure: boolean,
  maxAgeSeconds: number,
  crossSite = false
): string {
  const sameSite = crossSite && secure ? 'SameSite=None' : 'SameSite=Strict'
  const parts = [
    `${REAUTH_COOKIE}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    sameSite,
    `Max-Age=${maxAgeSeconds}`,
  ]
  if (secure) parts.push('Secure')
  return parts.join('; ')
}

export function generateSaltAndHashDigest(input: string): string {
  return createHash('sha256').update(input).digest('hex').slice(0, 12)
}
