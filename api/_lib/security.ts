import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { Redis } from '@upstash/redis'

export type SecurityEventSeverity = 'info' | 'low' | 'medium' | 'high' | 'critical'

export type SecurityEventType =
  | 'login_success'
  | 'login_failed'
  | 'login_locked'
  | 'mfa_failed'
  | 'reauth_success'
  | 'reauth_failed'
  | 'logout'
  | 'sessions_revoked'
  | 'unauthorized_access'
  | 'csrf_blocked'
  | 'rate_limited'
  | 'validation_rejected'
  | 'content_updated'
  | 'content_reset'
  | 'theme_draft'
  | 'theme_published'
  | 'theme_reset'
  | 'security_events_cleared'

export interface SecurityEventEntry {
  id: string
  timestamp: string
  type: SecurityEventType
  severity: SecurityEventSeverity
  detail: string
  actorIpTag: string
}

interface LocalSecurityState {
  sessionVersion: number
  events: SecurityEventEntry[]
}

const SECURITY_EVENTS_KEY = 'portfolio_security_events_v1'
const SESSION_VERSION_KEY = 'portfolio_session_version_v1'
const MAX_SECURITY_EVENTS = 80
const MAX_MEM_ENTRIES = 5000

const memoryRateMap = new Map<string, { count: number; resetAt: number }>()
const memoryFailMap = new Map<string, { count: number; lockedUntil: number; firstAt: number }>()
let memorySessionVersion = 1
let memoryEvents: SecurityEventEntry[] = []
let cachedKv: Redis | null | undefined

export function createSecurityKv(): Redis | null {
  if (cachedKv !== undefined) return cachedKv
  const url =
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    process.env.VERCEL_KV_REST_API_URL
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    process.env.VERCEL_KV_REST_API_TOKEN
  cachedKv = url && token ? new Redis({ url, token }) : null
  return cachedKv
}

export function isKvConfigured(): boolean {
  return createSecurityKv() !== null
}

function getLocalSecurityStatePath(): string {
  return path.resolve(process.cwd(), 'local-sync', 'security-state.json')
}

function readLocalSecurityState(): LocalSecurityState {
  const file = getLocalSecurityStatePath()
  try {
    if (fs.existsSync(file)) {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as Partial<LocalSecurityState>
      return {
        sessionVersion:
          typeof parsed.sessionVersion === 'number' && Number.isFinite(parsed.sessionVersion) && parsed.sessionVersion >= 1
            ? Math.floor(parsed.sessionVersion)
            : 1,
        events: Array.isArray(parsed.events) ? parsed.events.slice(0, MAX_SECURITY_EVENTS) : [],
      }
    }
  } catch {
    // ignore corrupt local state file
  }
  return { sessionVersion: memorySessionVersion, events: memoryEvents.slice(0, MAX_SECURITY_EVENTS) }
}

function writeLocalSecurityState(state: LocalSecurityState): void {
  memorySessionVersion = state.sessionVersion
  memoryEvents = state.events.slice(0, MAX_SECURITY_EVENTS)
  if (process.env.VERCEL) return
  try {
    const file = getLocalSecurityStatePath()
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, JSON.stringify(state), 'utf8')
  } catch {
    // ignore non-writable fs
  }
}

export function constantTimeEqual(a: string, b: string): boolean {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb)
}

export function readHeaderValue(
  headers: Record<string, string | string[] | undefined>,
  name: string
): string {
  const lower = name.toLowerCase()
  const val = headers[lower] ?? headers[name]
  if (Array.isArray(val)) return String(val[0] || '')
  return typeof val === 'string' ? val : ''
}

export function getClientIp(
  headers: Record<string, string | string[] | undefined>,
  remoteAddr?: string | null
): string {
  const vff = readHeaderValue(headers, 'x-vercel-forwarded-for')
  if (vff) return vff.split(',')[0].trim()
  const xff = readHeaderValue(headers, 'x-forwarded-for')
  if (xff) return xff.split(',')[0].trim()
  const realIp = readHeaderValue(headers, 'x-real-ip')
  if (realIp) return realIp.trim()
  return (remoteAddr || 'local').trim() || 'local'
}

export function maskIpForLog(ip: string): string {
  if (!ip || ip === 'local' || ip === '127.0.0.1' || ip === '::1') return 'local'
  const digest = createHash('sha256').update(`ip-tag:${ip}`).digest('hex').slice(0, 8)
  return `ip#${digest}`
}

function pruneMapIfFull<T extends { resetAt?: number; lockedUntil?: number }>(
  map: Map<string, T>,
  now: number
): void {
  if (map.size < MAX_MEM_ENTRIES) return
  for (const [k, v] of map.entries()) {
    const exp = v.resetAt ?? v.lockedUntil ?? 0
    if (exp > 0 && exp <= now) map.delete(k)
  }
  if (map.size >= MAX_MEM_ENTRIES) {
    const firstKey = map.keys().next().value
    if (firstKey !== undefined) map.delete(firstKey)
  }
}

export interface RateLimitResult {
  allowed: boolean
  limit: number
  remaining: number
  retryAfterSec: number
}

export async function checkRateLimit(
  bucketKey: string,
  limit: number,
  windowMs: number
): Promise<RateLimitResult> {
  const now = Date.now()
  const kv = createSecurityKv()
  if (kv) {
    try {
      const redisKey = `rl:${bucketKey}:${Math.floor(now / windowMs)}`
      const count = await kv.incr(redisKey)
      if (count === 1) {
        await kv.pexpire(redisKey, windowMs)
      }
      const allowed = count <= limit
      const windowEnd = (Math.floor(now / windowMs) + 1) * windowMs
      return {
        allowed,
        limit,
        remaining: Math.max(0, limit - count),
        retryAfterSec: allowed ? 0 : Math.max(1, Math.ceil((windowEnd - now) / 1000)),
      }
    } catch {
      // fall back to in-memory bucket if KV temporarily unreachable
    }
  }

  pruneMapIfFull(memoryRateMap, now)
  const existing = memoryRateMap.get(bucketKey)
  if (!existing || existing.resetAt <= now) {
    memoryRateMap.set(bucketKey, { count: 1, resetAt: now + windowMs })
    return { allowed: true, limit, remaining: Math.max(0, limit - 1), retryAfterSec: 0 }
  }
  existing.count += 1
  const allowed = existing.count <= limit
  return {
    allowed,
    limit,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSec: allowed ? 0 : Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  }
}

export interface LockoutStatus {
  locked: boolean
  failures: number
  retryAfterSec: number
}

const FAIL_WINDOW_MS = 15 * 60 * 1000

function computeLockDurationMs(failures: number): number {
  if (failures >= 12) return 15 * 60 * 1000 // 15 min
  if (failures >= 8) return 5 * 60 * 1000 // 5 min
  if (failures >= 5) return 60 * 1000 // 1 min
  return 0
}

export async function getLoginLockout(ip: string): Promise<LockoutStatus> {
  const now = Date.now()
  const key = `authfail:${ip}`
  const kv = createSecurityKv()
  if (kv) {
    try {
      const rec = await kv.get<{ count: number; lockedUntil: number; firstAt: number }>(key)
      if (!rec) return { locked: false, failures: 0, retryAfterSec: 0 }
      if (rec.lockedUntil > now) {
        return {
          locked: true,
          failures: rec.count,
          retryAfterSec: Math.max(1, Math.ceil((rec.lockedUntil - now) / 1000)),
        }
      }
      if (now - rec.firstAt > FAIL_WINDOW_MS) {
        return { locked: false, failures: 0, retryAfterSec: 0 }
      }
      return { locked: false, failures: rec.count, retryAfterSec: 0 }
    } catch {
      // fallback to memory map
    }
  }

  const mem = memoryFailMap.get(key)
  if (!mem) return { locked: false, failures: 0, retryAfterSec: 0 }
  if (mem.lockedUntil > now) {
    return {
      locked: true,
      failures: mem.count,
      retryAfterSec: Math.max(1, Math.ceil((mem.lockedUntil - now) / 1000)),
    }
  }
  if (now - mem.firstAt > FAIL_WINDOW_MS) {
    memoryFailMap.delete(key)
    return { locked: false, failures: 0, retryAfterSec: 0 }
  }
  return { locked: false, failures: mem.count, retryAfterSec: 0 }
}

export async function recordFailedLogin(ip: string): Promise<LockoutStatus> {
  const now = Date.now()
  const key = `authfail:${ip}`
  const kv = createSecurityKv()

  const nextFrom = (prev: { count: number; lockedUntil: number; firstAt: number } | null) => {
    const expiredWindow = !prev || now - prev.firstAt > FAIL_WINDOW_MS
    const count = expiredWindow ? 1 : prev.count + 1
    const firstAt = expiredWindow ? now : prev.firstAt
    const lockMs = computeLockDurationMs(count)
    const lockedUntil = lockMs > 0 ? Math.max(prev?.lockedUntil || 0, now + lockMs) : 0
    return { count, firstAt, lockedUntil }
  }

  if (kv) {
    try {
      const prev = await kv.get<{ count: number; lockedUntil: number; firstAt: number }>(key)
      const next = nextFrom(prev || null)
      await kv.set(key, next, { px: Math.max(FAIL_WINDOW_MS, next.lockedUntil - now + 1000) })
      return {
        locked: next.lockedUntil > now,
        failures: next.count,
        retryAfterSec: next.lockedUntil > now ? Math.max(1, Math.ceil((next.lockedUntil - now) / 1000)) : 0,
      }
    } catch {
      // fallback to memory map
    }
  }

  pruneMapIfFull(memoryFailMap, now)
  const prev = memoryFailMap.get(key) || null
  const next = nextFrom(prev)
  memoryFailMap.set(key, next)
  return {
    locked: next.lockedUntil > now,
    failures: next.count,
    retryAfterSec: next.lockedUntil > now ? Math.max(1, Math.ceil((next.lockedUntil - now) / 1000)) : 0,
  }
}

export async function clearLoginFailures(ip: string): Promise<void> {
  const key = `authfail:${ip}`
  memoryFailMap.delete(key)
  const kv = createSecurityKv()
  if (kv) {
    try {
      await kv.del(key)
    } catch {
      // ignore
    }
  }
}

/* ---------- RFC 6238 TOTP MFA ---------- */

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

function decodeBase32(input: string): Buffer | null {
  const clean = input.toUpperCase().replace(/[\s=-]/g, '')
  if (!clean || clean.length < 16) return null
  let bits = 0
  let value = 0
  const out: number[] = []
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i])
    if (idx === -1) return null
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return out.length >= 10 ? Buffer.from(out) : null
}

export function isTotpConfigured(): boolean {
  const secret = process.env.ADMIN_TOTP_SECRET?.trim() || ''
  return decodeBase32(secret) !== null
}

export function generateTotpCodeForCounter(secretBytes: Buffer, counter: number): string {
  const buf = Buffer.alloc(8)
  const high = Math.floor(counter / 0x100000000)
  const low = counter >>> 0
  buf.writeUInt32BE(high, 0)
  buf.writeUInt32BE(low, 4)
  const hmac = createHmac('sha1', secretBytes).update(buf).digest()
  const offset = hmac[hmac.length - 1] & 0x0f
  const binCode =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff)
  return String(binCode % 1_000_000).padStart(6, '0')
}

export function verifyTotpAgainstSecret(
  code: string,
  secretBase32: string,
  nowMs = Date.now()
): boolean {
  const secretBytes = decodeBase32(secretBase32)
  if (!secretBytes) return false
  const cleanCode = code.trim()
  if (!/^\d{6}$/.test(cleanCode)) return false
  const currentStep = Math.floor(nowMs / 1000 / 30)
  for (const offset of [-1, 0, 1]) {
    const candidate = generateTotpCodeForCounter(secretBytes, currentStep + offset)
    if (constantTimeEqual(cleanCode, candidate)) {
      return true
    }
  }
  return false
}

export function verifyTotpCode(code: string, nowMs = Date.now()): boolean {
  const secret = process.env.ADMIN_TOTP_SECRET?.trim() || ''
  return verifyTotpAgainstSecret(code, secret, nowMs)
}

/* ---------- Same-Origin, Allowlisted Cross-Origin & CSRF Validation ---------- */

const DEFAULT_ALLOWLISTED_ORIGINS = ['https://yashapar26.github.io']

export function getAllowedOriginsSet(): Set<string> {
  const out = new Set<string>(DEFAULT_ALLOWLISTED_ORIGINS)
  const extra = process.env.ALLOWED_ORIGINS || ''
  for (const part of extra.split(',')) {
    const trimmed = part.trim()
    if (!trimmed) continue
    try {
      const parsed = new URL(trimmed)
      if (parsed.protocol === 'https:' || (!process.env.VERCEL && parsed.protocol === 'http:')) {
        out.add(parsed.origin)
      }
    } catch {
      // ignore invalid origin strings in env
    }
  }
  return out
}

export function isAllowlistedCrossOrigin(
  headers: Record<string, string | string[] | undefined>
): { crossOrigin: boolean; allowed: boolean; origin: string } {
  const originRaw = readHeaderValue(headers, 'origin').trim()
  if (!originRaw) return { crossOrigin: false, allowed: true, origin: '' }
  try {
    const parsed = new URL(originRaw)
    const host = (readHeaderValue(headers, 'x-forwarded-host') || readHeaderValue(headers, 'host')).toLowerCase()
    if (host && parsed.host.toLowerCase() === host) {
      return { crossOrigin: false, allowed: true, origin: parsed.origin }
    }
    const allowlist = getAllowedOriginsSet()
    return { crossOrigin: true, allowed: allowlist.has(parsed.origin), origin: parsed.origin }
  } catch {
    return { crossOrigin: true, allowed: false, origin: originRaw }
  }
}

export function applyCorsAndPreflight(
  method: string | undefined,
  headers: Record<string, string | string[] | undefined>,
  res: {
    statusCode: number
    setHeader: (name: string, value: string | string[] | number) => unknown
    end: (chunk?: unknown) => unknown
  },
  options: { publicGet?: boolean } = {}
): boolean {
  const originInfo = isAllowlistedCrossOrigin(headers)
  const reqMethod = (method || 'GET').toUpperCase()

  if (originInfo.origin) {
    if (originInfo.crossOrigin && originInfo.allowed) {
      res.setHeader('access-control-allow-origin', originInfo.origin)
      res.setHeader('vary', 'Origin')
      res.setHeader('access-control-allow-credentials', 'true')
      res.setHeader('access-control-allow-methods', 'GET, POST, PUT, DELETE, OPTIONS')
      res.setHeader(
        'access-control-allow-headers',
        'Content-Type, x-csrf-token, x-admin-token, x-reauth-token, Authorization'
      )
      res.setHeader('access-control-max-age', '600')
    } else if (originInfo.crossOrigin && options.publicGet && (reqMethod === 'GET' || reqMethod === 'OPTIONS')) {
      res.setHeader('access-control-allow-origin', '*')
      res.setHeader('access-control-allow-methods', 'GET, OPTIONS')
      res.setHeader('access-control-allow-headers', 'Content-Type')
      res.setHeader('access-control-max-age', '600')
    }
  }

  if (reqMethod === 'OPTIONS') {
    if (originInfo.crossOrigin && !originInfo.allowed && !options.publicGet) {
      res.statusCode = 403
      res.end(JSON.stringify({ error: 'Cross-origin request denied' }))
      return true
    }
    res.statusCode = 204
    res.end()
    return true
  }

  return false
}

export interface CsrfCheckResult {
  ok: boolean
  reason?: string
}

export function verifySameOriginRequest(
  headers: Record<string, string | string[] | undefined>,
  options: { requireCsrfToken?: boolean; expectedCsrfToken?: string } = {}
): CsrfCheckResult {
  const originInfo = isAllowlistedCrossOrigin(headers)
  if (originInfo.origin && !originInfo.allowed) {
    return { ok: false, reason: 'Origin not in server allowlist' }
  }

  const secFetchSite = readHeaderValue(headers, 'sec-fetch-site').toLowerCase()
  if (secFetchSite === 'cross-site' && !(originInfo.crossOrigin && originInfo.allowed)) {
    return { ok: false, reason: 'Cross-site request blocked by Fetch Metadata policy' }
  }

  const host = (readHeaderValue(headers, 'x-forwarded-host') || readHeaderValue(headers, 'host')).toLowerCase()
  const referer = readHeaderValue(headers, 'referer')
  if (!originInfo.origin && referer && host) {
    try {
      const refParsed = new URL(referer)
      if (refParsed.host.toLowerCase() !== host && !getAllowedOriginsSet().has(refParsed.origin)) {
        return { ok: false, reason: 'Referer host mismatch' }
      }
    } catch {
      return { ok: false, reason: 'Malformed Referer header' }
    }
  }

  if (options.requireCsrfToken) {
    const expected = options.expectedCsrfToken || ''
    const headerCsrf = readHeaderValue(headers, 'x-csrf-token').trim()
    if (!expected || !headerCsrf || !constantTimeEqual(headerCsrf, expected)) {
      return { ok: false, reason: 'Missing or invalid CSRF token' }
    }
  }

  return { ok: true }
}

/* ---------- Session Version & Audit Events ---------- */

export async function getSessionVersion(): Promise<number> {
  const kv = createSecurityKv()
  if (kv) {
    try {
      const raw = await kv.get<number | string>(SESSION_VERSION_KEY)
      const num = typeof raw === 'number' ? raw : Number(raw)
      if (Number.isFinite(num) && num >= 1) {
        memorySessionVersion = Math.floor(num)
        return memorySessionVersion
      }
      return 1
    } catch {
      // fall through
    }
  }
  return readLocalSecurityState().sessionVersion
}

export async function bumpSessionVersion(): Promise<number> {
  const kv = createSecurityKv()
  if (kv) {
    try {
      const next = await kv.incr(SESSION_VERSION_KEY)
      memorySessionVersion = next
      return next
    } catch {
      // fall through
    }
  }
  const state = readLocalSecurityState()
  const next = state.sessionVersion + 1
  writeLocalSecurityState({ ...state, sessionVersion: next })
  return next
}

export async function recordSecurityEvent(
  type: SecurityEventType,
  severity: SecurityEventSeverity,
  detail: string,
  ip = 'local'
): Promise<void> {
  const entry: SecurityEventEntry = {
    id: randomBytes(6).toString('hex'),
    timestamp: new Date().toISOString(),
    type,
    severity,
    detail: detail.slice(0, 180),
    actorIpTag: maskIpForLog(ip),
  }

  const kv = createSecurityKv()
  if (kv) {
    try {
      const raw = await kv.get<SecurityEventEntry[] | string>(SECURITY_EVENTS_KEY)
      const list: SecurityEventEntry[] = Array.isArray(raw)
        ? raw
        : typeof raw === 'string'
          ? (JSON.parse(raw) as SecurityEventEntry[])
          : []
      const updated = [entry, ...(Array.isArray(list) ? list : [])].slice(0, MAX_SECURITY_EVENTS)
      await kv.set(SECURITY_EVENTS_KEY, JSON.stringify(updated), { px: 90 * 24 * 60 * 60 * 1000 })
      return
    } catch {
      // fall back to local store
    }
  }

  const state = readLocalSecurityState()
  const updated = [entry, ...state.events].slice(0, MAX_SECURITY_EVENTS)
  writeLocalSecurityState({ ...state, events: updated })
}

export async function getSecurityEvents(limit = 50): Promise<SecurityEventEntry[]> {
  const capped = Math.max(1, Math.min(MAX_SECURITY_EVENTS, limit))
  const kv = createSecurityKv()
  if (kv) {
    try {
      const raw = await kv.get<SecurityEventEntry[] | string>(SECURITY_EVENTS_KEY)
      const list: SecurityEventEntry[] = Array.isArray(raw)
        ? raw
        : typeof raw === 'string'
          ? (JSON.parse(raw) as SecurityEventEntry[])
          : []
      return Array.isArray(list) ? list.slice(0, capped) : []
    } catch {
      // fallback
    }
  }
  return readLocalSecurityState().events.slice(0, capped)
}

export async function clearSecurityEvents(): Promise<void> {
  const kv = createSecurityKv()
  if (kv) {
    try {
      await kv.del(SECURITY_EVENTS_KEY)
    } catch {
      // ignore
    }
  }
  const state = readLocalSecurityState()
  writeLocalSecurityState({ ...state, events: [] })
}

/* ---------- Input Sanitization & Safe URLs ---------- */

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])

export function hasDangerousPrototypeKey(val: unknown, depth = 0): boolean {
  if (depth > 24 || val === null || typeof val !== 'object') return false
  if (Array.isArray(val)) {
    return val.some((item) => hasDangerousPrototypeKey(item, depth + 1))
  }
  for (const key of Object.getOwnPropertyNames(val)) {
    if (FORBIDDEN_KEYS.has(key)) return true
    if (hasDangerousPrototypeKey((val as Record<string, unknown>)[key], depth + 1)) return true
  }
  return false
}

export function stripDangerousKeys<T>(val: T, depth = 0): T {
  if (depth > 24 || val === null || typeof val !== 'object') return val
  if (Array.isArray(val)) {
    return val.map((item) => stripDangerousKeys(item, depth + 1)) as unknown as T
  }
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(val as Record<string, unknown>)) {
    if (FORBIDDEN_KEYS.has(key)) continue
    out[key] = stripDangerousKeys((val as Record<string, unknown>)[key], depth + 1)
  }
  return out as T
}

export interface SafeUrlOptions {
  allowRelative?: boolean
  allowEmpty?: boolean
  allowMailto?: boolean
  allowTel?: boolean
  allowDataImage?: boolean
  allowDataPdf?: boolean
  maxDataLength?: number
}

const RASTER_DATA_RE = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i
const PDF_DATA_RE = /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/i

export function sanitizeSafeUrl(
  raw: unknown,
  opts: SafeUrlOptions = {}
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== 'string') {
    return opts.allowEmpty ? { ok: true, value: '' } : { ok: false, error: 'URL must be a string' }
  }
  const trimmed = raw.trim()
  if (!trimmed) {
    return opts.allowEmpty ? { ok: true, value: '' } : { ok: false, error: 'URL cannot be empty' }
  }

  // Strip ASCII control characters & zero-width whitespace tricks used to evade protocol checks
  const cleaned = trimmed.replace(/[\u0000-\u001F\u007F]/g, '')

  if (opts.allowRelative && cleaned.startsWith('/') && !cleaned.startsWith('//') && !cleaned.includes('..')) {
    if (cleaned.length > 512) return { ok: false, error: 'Relative path too long' }
    return { ok: true, value: cleaned }
  }

  const lower = cleaned.toLowerCase()

  // Explicitly block dangerous schemes & SVG XML scripts
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:text/html') ||
    lower.startsWith('data:image/svg+xml')
  ) {
    return { ok: false, error: 'Disallowed potentially executable URI scheme' }
  }

  if (opts.allowDataImage && lower.startsWith('data:image/')) {
    const cap = opts.maxDataLength ?? 1_400_000
    if (cleaned.length > cap) return { ok: false, error: 'Uploaded image payload exceeds size limit' }
    if (!RASTER_DATA_RE.test(cleaned)) {
      return { ok: false, error: 'Only base64 PNG, JPG, WebP, or GIF images are permitted' }
    }
    return { ok: true, value: cleaned }
  }

  if (opts.allowDataPdf && lower.startsWith('data:application/pdf')) {
    const cap = opts.maxDataLength ?? 3_000_000
    if (cleaned.length > cap) return { ok: false, error: 'Uploaded PDF payload exceeds 2.2 MB limit' }
    if (!PDF_DATA_RE.test(cleaned)) {
      return { ok: false, error: 'Malformed PDF data URI' }
    }
    return { ok: true, value: cleaned }
  }

  if (opts.allowMailto && lower.startsWith('mailto:')) {
    if (cleaned.length > 256) return { ok: false, error: 'mailto URI too long' }
    return { ok: true, value: cleaned }
  }

  if (opts.allowTel && lower.startsWith('tel:')) {
    if (cleaned.length > 64) return { ok: false, error: 'tel URI too long' }
    return { ok: true, value: cleaned }
  }

  if (lower.startsWith('https://') || (!process.env.VERCEL && lower.startsWith('http://'))) {
    if (cleaned.length > 2048) return { ok: false, error: 'URL too long' }
    try {
      const parsed = new URL(cleaned)
      if (parsed.protocol !== 'https:' && (process.env.VERCEL || parsed.protocol !== 'http:')) {
        return { ok: false, error: 'Unsupported URL protocol' }
      }
      return { ok: true, value: cleaned }
    } catch {
      return { ok: false, error: 'Invalid URL format' }
    }
  }

  return { ok: false, error: 'URL must use https://, an allowed relative /path, or safe media upload' }
}
