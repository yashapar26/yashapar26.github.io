const OVERRIDE_KEY = 'portfolio-api-base-v1'

function sanitizeApiOrigin(raw: string | undefined): string {
  if (!raw) return ''
  const trimmed = raw.trim().replace(/\/+$/, '')
  if (!trimmed) return ''
  try {
    const parsed = new URL(trimmed)
    const isLocalHost = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'
    if (parsed.protocol === 'https:' || (isLocalHost && parsed.protocol === 'http:')) {
      return parsed.origin
    }
  } catch {
    // invalid URL
  }
  return ''
}

export function getEnvApiBaseUrl(): string {
  return sanitizeApiOrigin(import.meta.env.VITE_API_BASE_URL)
}

export function getCustomApiBaseUrl(): string {
  if (typeof window === 'undefined') return ''
  try {
    return sanitizeApiOrigin(localStorage.getItem(OVERRIDE_KEY) || '')
  } catch {
    return ''
  }
}

export function getApiBaseUrl(): string {
  return getEnvApiBaseUrl() || getCustomApiBaseUrl()
}

export function setCustomApiBaseUrl(rawUrl: string): { ok: boolean; error?: string; value: string } {
  const clean = rawUrl.trim()
  if (!clean) {
    try {
      localStorage.removeItem(OVERRIDE_KEY)
    } catch {
      // ignore
    }
    return { ok: true, value: '' }
  }
  const normalized = sanitizeApiOrigin(clean)
  if (!normalized) {
    return { ok: false, error: 'Backend URL must be a valid https:// origin (or http://127.0.0.1 locally).', value: '' }
  }
  try {
    localStorage.setItem(OVERRIDE_KEY, normalized)
  } catch {
    // ignore
  }
  return { ok: true, value: normalized }
}

export function isCrossOriginApi(): boolean {
  const base = getApiBaseUrl()
  if (!base) return false
  if (typeof window === 'undefined') return true
  return base !== window.location.origin
}

export function hasApiEndpoint(): boolean {
  if (getApiBaseUrl()) return true
  if (typeof window === 'undefined') return false
  return !window.location.hostname.endsWith('.github.io')
}

export function getApiCredentialsMode(): RequestCredentials {
  return isCrossOriginApi() ? 'include' : 'same-origin'
}

export function apiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  const base = getApiBaseUrl()
  return base ? `${base}${normalized}` : normalized
}
