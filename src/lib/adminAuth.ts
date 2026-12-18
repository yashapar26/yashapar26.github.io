const AUTH_KEY = 'portfolio-admin-auth'
const LEGACY_TOKEN_KEY = 'portfolio-admin-sync-token'

let memoryCsrfToken = ''
let memoryAdminToken = ''
let cachedMfaEnabled = false

export type LoginStatus = 'ok' | 'invalid' | 'mfa_required' | 'locked' | 'unconfigured' | 'network'

export interface LoginResponse {
  status: LoginStatus
  retryAfterSec?: number
  message?: string
}

function readCsrfCookie(): string {
  if (typeof document === 'undefined') return ''
  const parts = document.cookie.split(';')
  for (const part of parts) {
    const eq = part.indexOf('=')
    if (eq === -1) continue
    const k = part.slice(0, eq).trim()
    if (k === 'portfolio_csrf') {
      try {
        return decodeURIComponent(part.slice(eq + 1).trim())
      } catch {
        return part.slice(eq + 1).trim()
      }
    }
  }
  return ''
}

export function getCsrfToken(): string {
  return memoryCsrfToken || readCsrfCookie()
}

export function syncCsrfToken(nextToken: string): void {
  if (nextToken && nextToken.trim()) {
    memoryCsrfToken = nextToken.trim()
  }
}

export function getAdminSyncToken(): string | null {
  return memoryAdminToken || null
}

export function isMfaServerEnabled(): boolean {
  return cachedMfaEnabled
}

export function getAdminMutationHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = { ...extra }
  const csrf = getCsrfToken()
  if (csrf) headers['x-csrf-token'] = csrf
  if (memoryAdminToken) headers['x-admin-token'] = memoryAdminToken
  return headers
}

export async function loginAdmin(
  email: string,
  password: string,
  customToken?: string,
  totp?: string
): Promise<LoginResponse> {
  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        email: email.trim(),
        password,
        ...(totp && totp.trim() ? { totp: totp.trim() } : {}),
      }),
    })
    const payload = (await res.json().catch(() => ({}))) as {
      ok?: boolean
      csrfToken?: string
      mfaEnabled?: boolean
      mfaRequired?: boolean
      retryAfterSec?: number
      error?: string
    }

    if (typeof payload.mfaEnabled === 'boolean') {
      cachedMfaEnabled = payload.mfaEnabled
    }

    if (res.ok) {
      sessionStorage.setItem(AUTH_KEY, 'true')
      // Clean up any legacy Web Storage token from older sessions; keep optional override in memory only
      try {
        sessionStorage.removeItem(LEGACY_TOKEN_KEY)
      } catch {
        // ignore
      }
      memoryCsrfToken = payload.csrfToken || readCsrfCookie()
      memoryAdminToken = customToken?.trim() || ''
      window.dispatchEvent(new Event('portfolio-auth-changed'))
      return { status: 'ok' }
    }

    if (res.status === 503) {
      return { status: 'unconfigured', message: payload.error }
    }
    if (res.status === 429) {
      return {
        status: 'locked',
        retryAfterSec: payload.retryAfterSec,
        message: payload.error || 'Too many failed attempts. Please wait before trying again.',
      }
    }
    if (payload.mfaRequired) {
      cachedMfaEnabled = true
      return {
        status: 'mfa_required',
        message: payload.error || 'Two-factor authenticator code required.',
      }
    }
    return { status: 'invalid', message: payload.error || 'Invalid credentials' }
  } catch {
    return { status: 'network', message: 'Unable to reach authentication server.' }
  }
}

export async function reauthenticateAdmin(
  password: string,
  totp?: string
): Promise<{ ok: boolean; mfaRequired?: boolean; retryAfterSec?: number; error?: string }> {
  try {
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: getAdminMutationHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'same-origin',
      body: JSON.stringify({
        action: 'reauth',
        password,
        ...(totp && totp.trim() ? { totp: totp.trim() } : {}),
      }),
    })
    const payload = (await res.json().catch(() => ({}))) as {
      ok?: boolean
      mfaRequired?: boolean
      retryAfterSec?: number
      error?: string
    }
    if (res.ok) return { ok: true }
    return {
      ok: false,
      mfaRequired: payload.mfaRequired,
      retryAfterSec: payload.retryAfterSec,
      error: payload.error || `Re-authentication failed (${res.status})`,
    }
  } catch {
    return { ok: false, error: 'Network error during verification' }
  }
}

export async function checkServerAuth(): Promise<boolean> {
  try {
    const res = await fetch('/api/auth', { credentials: 'same-origin' })
    if (!res.ok) return false
    const data = (await res.json()) as {
      authenticated?: boolean
      mfaEnabled?: boolean
      csrfToken?: string
    }
    if (typeof data.mfaEnabled === 'boolean') {
      cachedMfaEnabled = data.mfaEnabled
    }
    const authed = Boolean(data.authenticated)
    if (authed) {
      sessionStorage.setItem(AUTH_KEY, 'true')
      if (data.csrfToken) memoryCsrfToken = data.csrfToken
    } else {
      sessionStorage.removeItem(AUTH_KEY)
      memoryCsrfToken = ''
      memoryAdminToken = ''
    }
    try {
      sessionStorage.removeItem(LEGACY_TOKEN_KEY)
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event('portfolio-auth-changed'))
    return authed
  } catch {
    return isAdminAuthed()
  }
}

export function isAdminAuthed(): boolean {
  return sessionStorage.getItem(AUTH_KEY) === 'true'
}

export function logoutAdmin(revokeAll = false) {
  sessionStorage.removeItem(AUTH_KEY)
  try {
    sessionStorage.removeItem(LEGACY_TOKEN_KEY)
  } catch {
    // ignore
  }
  const headers = revokeAll ? getAdminMutationHeaders() : {}
  memoryCsrfToken = ''
  memoryAdminToken = ''
  fetch(revokeAll ? '/api/auth?scope=all' : '/api/auth', {
    method: 'DELETE',
    headers,
    credentials: 'same-origin',
  }).catch(() => {})
  window.dispatchEvent(new Event('portfolio-auth-changed'))
}
