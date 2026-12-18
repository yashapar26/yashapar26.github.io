import {
  getSessionSecret,
  hasDedicatedSessionSecret,
  isHttpsRequest,
  isPasswordHashConfigured,
  isUsingDefaultLocalFallback,
  SESSION_TTL_SECONDS,
  IDLE_TIMEOUT_SECONDS,
} from './auth.js'
import {
  getSecurityEvents,
  getSessionVersion,
  isKvConfigured,
  isTotpConfigured,
  type SecurityEventEntry,
} from './security.js'

export interface SecurityCheckItem {
  id: string
  category: 'Authentication' | 'Sessions & CSRF' | 'API & Validation' | 'Infrastructure' | 'Dependencies' | 'Headers'
  title: string
  status: 'pass' | 'warn' | 'fail'
  severity: 'info' | 'low' | 'medium' | 'high' | 'critical'
  summary: string
  remediation?: string
}

export interface DependencyAuditBaseline {
  auditedAt: string
  prodDependencies: number
  devDependencies: number
  prodVulnerabilities: {
    critical: number
    high: number
    moderate: number
    low: number
    total: number
  }
  devVulnerabilities: {
    critical: number
    high: number
    moderate: number
    low: number
    total: number
  }
  notes: string
}

export interface SecurityPostureReport {
  computedAt: string
  environment: 'vercel-production' | 'local-runtime'
  httpsDetected: boolean
  mfaEnabled: boolean
  kvConfigured: boolean
  sessionVersion: number
  ttlSeconds: number
  idleTimeoutSeconds: number
  summary: {
    pass: number
    warn: number
    fail: number
    openHighOrCritical: number
    openMedium: number
    openLow: number
  }
  checks: SecurityCheckItem[]
  dependencyBaseline: DependencyAuditBaseline
  events: SecurityEventEntry[]
}

const VERIFIED_NPM_AUDIT_BASELINE: DependencyAuditBaseline = {
  auditedAt: '2026-12-18T15:02:00Z',
  prodDependencies: 23,
  devDependencies: 445,
  prodVulnerabilities: { critical: 0, high: 0, moderate: 0, low: 0, total: 0 },
  devVulnerabilities: { critical: 1, high: 5, moderate: 3, low: 0, total: 9 },
  notes:
    'Zero vulnerabilities across all 23 runtime dependencies shipped to visitors. Non-breaking npm audit fix eliminated cross-spawn & minimatch advisories (11 -> 9 dev/build-tool advisories remaining in vite <=6.4.5 & @vercel/node); dev/preview server binds 127.0.0.1 by default to mitigate network RCE exposure (GHSA-p4f5-76q4-ffq7).',
}

export async function buildSecurityPostureReport(
  headers: Record<string, string | string[] | undefined>
): Promise<SecurityPostureReport> {
  const [sessionVersion, events] = await Promise.all([getSessionVersion(), getSecurityEvents(50)])

  const hasHash = isPasswordHashConfigured()
  const hasExplicitPass = Boolean(process.env.ADMIN_PASSWORD?.trim())
  const usingFallback = isUsingDefaultLocalFallback()
  const hasSessionSecret = Boolean(getSessionSecret())
  const dedicatedSecret = hasDedicatedSessionSecret()
  const mfaEnabled = isTotpConfigured()
  const kvConfigured = isKvConfigured()
  const httpsDetected = isHttpsRequest(headers)
  const isProd = Boolean(process.env.VERCEL)

  const checks: SecurityCheckItem[] = [
    {
      id: 'auth_credentials',
      category: 'Authentication',
      title: 'Admin Credential Hardening',
      status: hasHash ? 'pass' : usingFallback ? 'warn' : hasExplicitPass ? 'warn' : 'fail',
      severity: hasHash ? 'info' : usingFallback ? 'high' : hasExplicitPass ? 'medium' : 'critical',
      summary: hasHash
        ? 'Salted PBKDF2/scrypt ADMIN_PASSWORD_HASH verification active.'
        : usingFallback
          ? 'Local development default credentials active (non-production fallback).'
          : hasExplicitPass
            ? 'Plaintext ADMIN_PASSWORD env var active; functional over constant-time SHA-256 comparison.'
            : 'No admin passcode configured in environment.',
      remediation: hasHash
        ? undefined
        : 'Generate a salted scrypt or PBKDF2 hash and set ADMIN_PASSWORD_HASH + ADMIN_EMAIL in Vercel environment variables.',
    },
    {
      id: 'session_signing_key',
      category: 'Sessions & CSRF',
      title: 'Session Signing Key Isolation',
      status: dedicatedSecret ? 'pass' : hasSessionSecret ? 'warn' : 'fail',
      severity: dedicatedSecret ? 'info' : hasSessionSecret ? 'medium' : 'critical',
      summary: dedicatedSecret
        ? 'Dedicated ADMIN_SESSION_SECRET HMAC-SHA256 key configured.'
        : hasSessionSecret
          ? 'Using domain-derived fallback key; set explicit ADMIN_SESSION_SECRET in production.'
          : 'No session signing key available.',
      remediation: dedicatedSecret
        ? undefined
        : 'Set a 32+ byte random ADMIN_SESSION_SECRET in Vercel Project Settings -> Environment Variables.',
    },
    {
      id: 'mfa_totp',
      category: 'Authentication',
      title: 'Multi-Factor Authentication (TOTP RFC 6238)',
      status: mfaEnabled ? 'pass' : 'warn',
      severity: mfaEnabled ? 'info' : 'medium',
      summary: mfaEnabled
        ? '6-digit TOTP verification enforced on login and sensitive step-up actions.'
        : 'Optional TOTP MFA is supported by the backend but ADMIN_TOTP_SECRET is not set yet.',
      remediation: mfaEnabled
        ? undefined
        : 'Set ADMIN_TOTP_SECRET (Base32) in server environment variables and enroll it in your authenticator app.',
    },
    {
      id: 'session_csrf',
      category: 'Sessions & CSRF',
      title: 'Cookie Hardening, Idle Timeout & CSRF Protection',
      status: 'pass',
      severity: 'info',
      summary:
        'HttpOnly + SameSite=Lax cookies, 2h idle timeout, 24h max TTL, versioned global revocation, Sec-Fetch-Site/Origin verification, and session-bound x-csrf-token enforcement.',
    },
    {
      id: 'rate_limit_lockout',
      category: 'API & Validation',
      title: 'Brute-Force Rate Limiting & Progressive Lockout',
      status: 'pass',
      severity: 'info',
      summary:
        'Login limited to 10 requests/min per IP with progressive 1m/5m/15m temporary lockouts after 5/8/12 failed attempts; mutations capped at 40/min.',
    },
    {
      id: 'input_upload_guard',
      category: 'API & Validation',
      title: 'Schema Validation, XSS Upload Guard & Body Limits',
      status: 'pass',
      severity: 'info',
      summary:
        'Deep content & theme schema checks strip __proto__/constructor/prototype keys, enforce 4.5 MB body caps, validate magic bytes on image/PDF uploads, and block javascript:/SVG scriptable URIs.',
    },
    {
      id: 'kv_persistence',
      category: 'Infrastructure',
      title: 'Database / KV Persistence & State Isolation',
      status: kvConfigured ? 'pass' : isProd ? 'fail' : 'warn',
      severity: kvConfigured ? 'info' : isProd ? 'high' : 'low',
      summary: kvConfigured
        ? 'Upstash Redis KV connected server-side with zero private tokens bundled to frontend.'
        : isProd
          ? 'Vercel KV / Upstash environment variables missing in production.'
          : 'Running against local file store (local-sync/). Production persistence requires Upstash Redis.',
      remediation: kvConfigured
        ? undefined
        : 'Link Upstash Redis (UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN) in Vercel environment variables.',
    },
    {
      id: 'security_headers_csp',
      category: 'Headers',
      title: 'Security Headers & Strict Script CSP',
      status: httpsDetected ? 'pass' : 'warn',
      severity: 'low',
      summary: httpsDetected
        ? "Strict CSP (script-src 'self', frame-ancestors 'none', object-src 'none'), X-Frame-Options: DENY, XCTO: nosniff, Referrer-Policy, COOP: same-origin, Permissions-Policy, and HSTS active."
        : "Strict CSP (script-src 'self', frame-ancestors 'none'), X-Frame-Options: DENY, XCTO: nosniff, Referrer-Policy, COOP, and Permissions-Policy active on local HTTP; HSTS applies automatically over HTTPS in production.",
      remediation: httpsDetected ? undefined : 'Deploy over HTTPS so HSTS and Secure cookie flags enforce transport encryption.',
    },
    {
      id: 'dependency_audit',
      category: 'Dependencies',
      title: 'NPM Supply-Chain & Vulnerability Audit',
      status: VERIFIED_NPM_AUDIT_BASELINE.devVulnerabilities.total > 0 ? 'warn' : 'pass',
      severity: VERIFIED_NPM_AUDIT_BASELINE.devVulnerabilities.critical > 0 ? 'high' : 'info',
      summary: `Prod runtime deps: 0 vulnerabilities. Dev/build toolchain: ${VERIFIED_NPM_AUDIT_BASELINE.devVulnerabilities.total} advisories (${VERIFIED_NPM_AUDIT_BASELINE.devVulnerabilities.critical} critical, ${VERIFIED_NPM_AUDIT_BASELINE.devVulnerabilities.high} high, ${VERIFIED_NPM_AUDIT_BASELINE.devVulnerabilities.moderate} mod).`,
      remediation:
        'Schedule major-version upgrade of devDependencies (vite >=6.4.6 or 8.x and @vercel/node >=4.x) in a dedicated build test.',
    },
  ]

  let pass = 0
  let warn = 0
  let fail = 0
  let openHighOrCritical = 0
  let openMedium = 0
  let openLow = 0

  for (const item of checks) {
    if (item.status === 'pass') pass += 1
    else if (item.status === 'warn') warn += 1
    else fail += 1

    if (item.status !== 'pass') {
      if (item.severity === 'critical' || item.severity === 'high') openHighOrCritical += 1
      else if (item.severity === 'medium') openMedium += 1
      else if (item.severity === 'low') openLow += 1
    }
  }

  return {
    computedAt: new Date().toISOString(),
    environment: isProd ? 'vercel-production' : 'local-runtime',
    httpsDetected,
    mfaEnabled,
    kvConfigured,
    sessionVersion,
    ttlSeconds: SESSION_TTL_SECONDS,
    idleTimeoutSeconds: IDLE_TIMEOUT_SECONDS,
    summary: { pass, warn, fail, openHighOrCritical, openMedium, openLow },
    checks,
    dependencyBaseline: VERIFIED_NPM_AUDIT_BASELINE,
    events,
  }
}
