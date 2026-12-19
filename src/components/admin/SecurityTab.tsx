import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle, Check, CheckCircle2, Copy, KeyRound, Lock, RefreshCw, Shield,
  ShieldAlert, ShieldCheck, Trash2, Wrench, XCircle,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Switch } from '@/components/ui/Switch'
import { apiUrl, getApiCredentialsMode } from '@/lib/apiBase'
import {
  getAdminMutationHeaders, isMfaServerEnabled, logoutAdmin, reauthenticateAdmin, syncCsrfToken,
} from '@/lib/adminAuth'
import { cn } from '@/lib/utils'
import { cardSurfaceCls, inputCls, labelCls, SectionHeader } from './AdminUi'

type NotifyFn = (message: string, undo?: () => void) => void

interface SecurityCheckItem {
  id: string
  category: string
  title: string
  status: 'pass' | 'warn' | 'fail'
  severity: 'info' | 'low' | 'medium' | 'high' | 'critical'
  summary: string
  remediation?: string
}

interface SecurityEventEntry {
  id: string
  timestamp: string
  type: string
  severity: 'info' | 'low' | 'medium' | 'high' | 'critical'
  detail: string
  actorIpTag: string
}

interface SecurityPostureReport {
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
  dependencyBaseline: {
    auditedAt: string
    prodDependencies: number
    devDependencies: number
    prodVulnerabilities: { critical: number; high: number; moderate: number; low: number; total: number }
    devVulnerabilities: { critical: number; high: number; moderate: number; low: number; total: number }
    notes: string
  }
  events: SecurityEventEntry[]
}

interface SetupDraftKeys {
  sessionSecret: string
  totpSecret: string
  otpAuthUri: string
}

const statusIcon = {
  pass: CheckCircle2,
  warn: AlertTriangle,
  fail: XCircle,
}

const statusTone = {
  pass: 'text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
  warn: 'text-amber-700 dark:text-amber-400 bg-amber-500/10 border-amber-500/25',
  fail: 'text-rose-700 dark:text-rose-400 bg-rose-500/10 border-rose-500/25',
}

export function SecurityTab({ notify }: { notify: NotifyFn }) {
  const [report, setReport] = useState<SecurityPostureReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState('')
  const [checkFilter, setCheckFilter] = useState<'all' | 'action' | 'pass'>('all')

  const [pendingAction, setPendingAction] = useState<'revoke_sessions' | 'clear_events' | null>(null)
  const [reauthPass, setReauthPass] = useState('')
  const [reauthTotp, setReauthTotp] = useState('')
  const [actionBusy, setActionBusy] = useState(false)
  const [actionErr, setActionErr] = useState('')

  // Guided local credentials & 2FA hardening drawer
  const [wizardOpen, setWizardOpen] = useState(false)
  const [wizardBusy, setWizardBusy] = useState(false)
  const [wizardErr, setWizardErr] = useState('')
  const [draftKeys, setDraftKeys] = useState<SetupDraftKeys | null>(null)
  const [currentPass, setCurrentPass] = useState('')
  const [currentTotp, setCurrentTotp] = useState('')
  const [newPass, setNewPass] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const [enableTotp, setEnableTotp] = useState(true)
  const [testTotp, setTestTotp] = useState('')
  const [copiedUri, setCopiedUri] = useState(false)

  const loadPosture = useCallback(async () => {
    setLoading(true)
    setErr('')
    try {
      const res = await fetch(apiUrl('/api/security'), {
        headers: getAdminMutationHeaders(),
        credentials: getApiCredentialsMode(),
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string }
        setErr(body.error || `Failed to load security telemetry (${res.status})`)
        setLoading(false)
        return
      }
      const data = (await res.json()) as { report?: SecurityPostureReport }
      if (data.report) setReport(data.report)
    } catch {
      setErr('Unable to reach /api/security telemetry endpoint.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadPosture()
  }, [loadPosture])

  const openHardeningWizard = () => {
    setWizardErr('')
    setWizardOpen(true)
  }

  const applyLocalHardening = async () => {
    setWizardErr('')
    if (!currentPass.trim()) {
      setWizardErr('Enter your current admin passcode to authorize changes.')
      return
    }
    const trimmedNewPass = newPass.trim()
    if (trimmedNewPass.length < 6 || trimmedNewPass.length > 20) {
      setWizardErr('Choose a new passcode between 6 and 20 characters.')
      return
    }
    if (enableTotp && (!/^\d{6}$/.test(testTotp.trim()))) {
      setWizardErr('Add the secret to your authenticator app and enter the 6-digit code first so you do not get locked out.')
      return
    }

    setWizardBusy(true)
    const stepUp = await reauthenticateAdmin(currentPass, currentTotp)
    if (!stepUp.ok) {
      setWizardBusy(false)
      setWizardErr(stepUp.error || 'Current passcode verification failed.')
      return
    }

    let keys = draftKeys
    if (!keys) {
      const prevRes = await fetch(apiUrl('/api/security'), {
        method: 'POST',
        headers: getAdminMutationHeaders({ 'Content-Type': 'application/json' }),
        credentials: getApiCredentialsMode(),
        body: JSON.stringify({ action: 'preview_setup_keys' }),
      })
      if (!prevRes.ok) {
        setWizardBusy(false)
        setWizardErr('Could not generate random signing secrets on server.')
        return
      }
      keys = (await prevRes.json()) as SetupDraftKeys
      setDraftKeys(keys)
    }

    const res = await fetch(apiUrl('/api/security'), {
      method: 'POST',
      headers: getAdminMutationHeaders({ 'Content-Type': 'application/json' }),
      credentials: getApiCredentialsMode(),
      body: JSON.stringify({
        action: 'apply_local_env',
        email: adminEmail.trim(),
        newPassword: newPass.trim(),
        sessionSecret: keys.sessionSecret,
        enableTotp,
        totpSecret: keys.totpSecret,
        testTotp: testTotp.trim(),
      }),
    })
    const payload = (await res.json().catch(() => ({}))) as {
      ok?: boolean
      error?: string
      csrfToken?: string
      report?: SecurityPostureReport
    }
    setWizardBusy(false)
    if (!res.ok) {
      setWizardErr(payload.error || `Failed to save .env.local (${res.status})`)
      return
    }
    if (payload.csrfToken) syncCsrfToken(payload.csrfToken)
    if (payload.report) setReport(payload.report)
    setWizardOpen(false)
    setCurrentPass('')
    setCurrentTotp('')
    setNewPass('')
    setTestTotp('')
    setDraftKeys(null)
    notify('Credentials & signing keys saved to .env.local')
  }

  const executeProtectedAction = async () => {
    if (!pendingAction) return
    setActionBusy(true)
    setActionErr('')

    const tryPost = async () =>
      fetch(apiUrl('/api/security'), {
        method: 'POST',
        headers: getAdminMutationHeaders({ 'Content-Type': 'application/json' }),
        credentials: getApiCredentialsMode(),
        body: JSON.stringify({ action: pendingAction }),
      })

    let res = await tryPost()
    if (res.status === 428) {
      if (!reauthPass.trim()) {
        setActionBusy(false)
        setActionErr('Enter your admin passcode to confirm this sensitive action.')
        return
      }
      const stepUp = await reauthenticateAdmin(reauthPass, reauthTotp)
      if (!stepUp.ok) {
        setActionBusy(false)
        setActionErr(stepUp.error || 'Step-up verification failed.')
        return
      }
      res = await tryPost()
    }

    const payload = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string }
    setActionBusy(false)
    if (!res.ok) {
      setActionErr(payload.error || `Action failed (${res.status})`)
      return
    }

    const finished = pendingAction
    setPendingAction(null)
    setReauthPass('')
    setReauthTotp('')

    if (finished === 'revoke_sessions') {
      notify('All active sessions revoked — signing out')
      logoutAdmin(false)
      window.location.hash = '#admin'
      return
    }
    notify('Security event history cleared')
    await loadPosture()
  }

  const hasCredentialWarn = Boolean(
    report?.checks.some(
      (c) =>
        (c.id === 'auth_credentials' || c.id === 'session_signing_key' || c.id === 'mfa_totp') &&
        c.status !== 'pass'
    )
  )

  const filteredChecks =
    report?.checks.filter((item) => {
      if (checkFilter === 'action') return item.status !== 'pass'
      if (checkFilter === 'pass') return item.status === 'pass'
      return true
    }) || []

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Security Overview"
        description="Live runtime verification of authentication, MFA, sessions, input guards, dependencies, and recent security events."
        extra={
          <Button variant="outline" size="sm" className="h-9" onClick={() => void loadPosture()} disabled={loading}>
            <RefreshCw className={cn('h-3.5 w-3.5 mr-1.5', loading && 'animate-spin')} />
            Refresh Telemetry
          </Button>
        }
      />

      {err && (
        <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-xs text-rose-600 dark:text-rose-400">
          {err}
        </div>
      )}

      {report && (
        <>
          {/* Verified Summary Metrics */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card className={cardSurfaceCls}>
              <CardContent className="p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Verified Checks</p>
                <p className="text-2xl font-bold mt-1 text-emerald-600 dark:text-emerald-400">
                  {report.summary.pass} / {report.checks.length}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {report.summary.warn} warnings · {report.summary.fail} failures
                </p>
              </CardContent>
            </Card>

            <Card className={cardSurfaceCls}>
              <CardContent className="p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">MFA (TOTP 2FA)</p>
                <p
                  className={cn(
                    'text-lg font-bold mt-1',
                    report.mfaEnabled ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                  )}
                >
                  {report.mfaEnabled ? 'Enforced' : 'Not Configured'}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {report.mfaEnabled ? 'RFC 6238 active' : 'Set ADMIN_TOTP_SECRET'}
                </p>
              </CardContent>
            </Card>

            <Card className={cardSurfaceCls}>
              <CardContent className="p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">KV / Transport</p>
                <p className="text-lg font-bold mt-1">
                  {report.kvConfigured ? 'Upstash KV' : 'Local Sync'}
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {report.httpsDetected ? 'HTTPS active' : 'HTTP local origin'} · v{report.sessionVersion}
                </p>
              </CardContent>
            </Card>

            <Card className={cardSurfaceCls}>
              <CardContent className="p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Runtime Deps Audit</p>
                <p className="text-lg font-bold mt-1 text-emerald-600 dark:text-emerald-400">
                  {report.dependencyBaseline.prodVulnerabilities.total} prod CVEs
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  {report.dependencyBaseline.devVulnerabilities.total} dev-tool advisories
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Open Findings Severity Summary */}
          <Card className={cardSurfaceCls}>
            <CardContent className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-primary/15 flex items-center justify-center">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-semibold">
                    Runtime Environment: {report.environment === 'vercel-production' ? 'Vercel Production' : 'Local Runtime'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Session: {Math.round(report.idleTimeoutSeconds / 60)}m idle / {Math.round(report.ttlSeconds / 3600)}h max · Last checked{' '}
                    {new Date(report.computedAt).toLocaleTimeString()}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400 font-medium">
                  High/Crit Open: {report.summary.openHighOrCritical}
                </span>
                <span className="px-2.5 py-1 rounded-lg border border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400 font-medium">
                  Medium Open: {report.summary.openMedium}
                </span>
                <span className="px-2.5 py-1 rounded-lg border border-border/60 bg-secondary/70 text-muted-foreground font-medium">
                  Low Open: {report.summary.openLow}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Verified Security Checks + Filter + Guided Hardening Helper */}
          <Card className={cardSurfaceCls}>
            <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" /> Live Control Verification
              </CardTitle>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'action', 'pass'] as const).map((f) => {
                  const count =
                    f === 'all'
                      ? report.checks.length
                      : f === 'action'
                        ? report.summary.warn + report.summary.fail
                        : report.summary.pass
                  const label = f === 'all' ? 'All' : f === 'action' ? 'Needs Action' : 'Passing'
                  return (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setCheckFilter(f)}
                      className={cn(
                        'px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors',
                        checkFilter === f
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-secondary/60 text-muted-foreground border-border/50 hover:text-foreground'
                      )}
                    >
                      {label} ({count})
                    </button>
                  )
                })}
                {report.environment === 'local-runtime' && hasCredentialWarn && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 px-2.5 text-xs ml-1"
                    onClick={openHardeningWizard}
                  >
                    <Wrench className="h-3 w-3 mr-1" /> Configure Keys &amp; 2FA
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {wizardOpen && report.environment === 'local-runtime' && (
                <div className="rounded-xl border border-primary/40 bg-primary/5 p-4 space-y-3 mb-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">Configure Local Salted Hash, Session Key &amp; 2FA (.env.local)</p>
                    <button
                      type="button"
                      onClick={() => setWizardOpen(false)}
                      className="text-xs text-muted-foreground hover:text-foreground"
                    >
                      Close
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Writes salted scrypt credentials and a 256-bit signing key into gitignored <code className="px-1 py-0.5 rounded bg-muted">.env.local</code> and updates checks immediately.
                  </p>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className={labelCls}>Current Passcode (verify first)</label>
                      <input
                        type="password"
                        placeholder="Enter current admin passcode"
                        value={currentPass}
                        onChange={(e) => setCurrentPass(e.target.value)}
                        className={cn(inputCls, 'h-9 text-xs')}
                      />
                    </div>
                    {(report.mfaEnabled || isMfaServerEnabled()) && (
                      <div>
                        <label className={labelCls}>Current 2FA Code</label>
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          placeholder="6-digit code"
                          value={currentTotp}
                          onChange={(e) => setCurrentTotp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          className={cn(inputCls, 'h-9 font-mono text-xs')}
                        />
                      </div>
                    )}
                    <div>
                      <label className={labelCls}>Admin Email</label>
                      <input
                        type="email"
                        placeholder="Leave blank to keep existing email"
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        className={cn(inputCls, 'h-9 text-xs')}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>New Strong Passcode (6 to 20 chars)</label>
                      <input
                        type="password"
                        minLength={6}
                        maxLength={20}
                        placeholder="6 to 20 characters"
                        value={newPass}
                        onChange={(e) => setNewPass(e.target.value)}
                        className={cn(inputCls, 'h-9 text-xs')}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <p className="text-xs font-semibold">Enable RFC 6238 Authenticator App (2FA)</p>
                      <p className="text-[11px] text-muted-foreground">Recommended: requires 6-digit TOTP on sign-in</p>
                    </div>
                    <Switch checked={enableTotp} onCheckedChange={setEnableTotp} />
                  </div>

                  {enableTotp && (
                    <div className="rounded-lg border border-border/60 bg-background/60 p-3 space-y-2">
                      {!draftKeys ? (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs"
                          disabled={wizardBusy}
                          onClick={() => {
                            void (async () => {
                              setWizardErr('')
                              if (!currentPass.trim()) {
                                setWizardErr('Enter your current passcode first to generate a 2FA secret.')
                                return
                              }
                              const step = await reauthenticateAdmin(currentPass, currentTotp)
                              if (!step.ok) {
                                setWizardErr(step.error || 'Verification failed')
                                return
                              }
                              const r = await fetch(apiUrl('/api/security'), {
                                method: 'POST',
                                headers: getAdminMutationHeaders({ 'Content-Type': 'application/json' }),
                                credentials: getApiCredentialsMode(),
                                body: JSON.stringify({ action: 'preview_setup_keys' }),
                              })
                              if (r.ok) {
                                const d = (await r.json()) as SetupDraftKeys
                                setDraftKeys(d)
                              } else {
                                setWizardErr('Could not generate 2FA keys.')
                              }
                            })()
                          }}
                        >
                          Generate 2FA Secret &amp; Signing Key
                        </Button>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-mono break-all">Base32 Secret: {draftKeys.totpSecret}</span>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-xs"
                              onClick={() => {
                                void navigator.clipboard.writeText(draftKeys.otpAuthUri)
                                setCopiedUri(true)
                                setTimeout(() => setCopiedUri(false), 1800)
                              }}
                            >
                              {copiedUri ? <Check className="h-3 w-3 mr-1" /> : <Copy className="h-3 w-3 mr-1" />}
                              Copy otpauth URI
                            </Button>
                          </div>
                          <div>
                            <label className={labelCls}>Verify 6-digit code from Authenticator App</label>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              placeholder="Enter 6-digit code to verify before saving"
                              value={testTotp}
                              onChange={(e) => setTestTotp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                              className={cn(inputCls, 'h-9 max-w-xs font-mono text-xs')}
                            />
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {wizardErr && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{wizardErr}</p>}

                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" className="h-9" disabled={wizardBusy} onClick={() => void applyLocalHardening()}>
                      {wizardBusy ? 'Saving…' : 'Save & Verify Checks'}
                    </Button>
                    <Button size="sm" variant="ghost" className="h-9" onClick={() => setWizardOpen(false)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              {filteredChecks.map((item) => {
                const Icon = statusIcon[item.status]
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border/50 bg-secondary/45 p-3.5 flex flex-col gap-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Icon
                          className={cn(
                            'h-4 w-4 flex-shrink-0',
                            item.status === 'pass'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : item.status === 'warn'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-rose-600 dark:text-rose-400'
                          )}
                        />
                        <span className="text-sm font-semibold">{item.title}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-background/70 border border-border/50 text-muted-foreground">
                          {item.category}
                        </span>
                      </div>
                      <span className={cn('text-[11px] font-semibold uppercase px-2 py-0.5 rounded-md border', statusTone[item.status])}>
                        {item.status}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground pl-6">{item.summary}</p>
                    {item.remediation && (
                      <p className="text-xs text-amber-700 dark:text-amber-400 pl-6 font-medium">
                        Action: {item.remediation}
                      </p>
                    )}
                  </div>
                )
              })}
            </CardContent>
          </Card>

          {/* Session Governance & Step-Up Actions */}
          <Card className={cardSurfaceCls}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Lock className="h-4 w-4 text-primary" /> Session Control &amp; Audit Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="destructive"
                  size="sm"
                  className="h-9"
                  onClick={() => {
                    setActionErr('')
                    setPendingAction('revoke_sessions')
                  }}
                >
                  <KeyRound className="h-3.5 w-3.5 mr-1.5" /> Revoke All Active Sessions
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9"
                  onClick={() => {
                    setActionErr('')
                    setPendingAction('clear_events')
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Clear Event History
                </Button>
              </div>

              {pendingAction && (
                <div className="rounded-xl border border-primary/35 bg-primary/5 p-3.5 space-y-2.5">
                  <p className="text-xs font-semibold">
                    Step-up verification required ({pendingAction === 'revoke_sessions' ? 'Revoke all sessions' : 'Clear audit log'}) — confirm passcode
                    {report.mfaEnabled || isMfaServerEnabled() ? ' & 2FA code' : ''}:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="password"
                      placeholder="Admin passcode"
                      value={reauthPass}
                      onChange={(e) => setReauthPass(e.target.value)}
                      className={cn(inputCls, 'h-9 max-w-xs text-xs')}
                    />
                    {(report.mfaEnabled || isMfaServerEnabled()) && (
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="6-digit 2FA"
                        value={reauthTotp}
                        onChange={(e) => setReauthTotp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        className={cn(inputCls, 'h-9 w-32 font-mono text-xs')}
                      />
                    )}
                    <Button size="sm" className="h-9" disabled={actionBusy} onClick={() => void executeProtectedAction()}>
                      {actionBusy ? 'Verifying…' : 'Authorize'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-9"
                      disabled={actionBusy}
                      onClick={() => {
                        setPendingAction(null)
                        setActionErr('')
                        setReauthPass('')
                        setReauthTotp('')
                      }}
                    >
                      Cancel
                    </Button>
                  </div>
                  {actionErr && <p className="text-xs text-rose-600 dark:text-rose-400 font-medium">{actionErr}</p>}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Secret-Redacted Security Events */}
          <Card className={cardSurfaceCls}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-primary" /> Recent Security Events ({report.events.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {report.events.length === 0 ? (
                <p className="text-xs text-muted-foreground py-3">
                  No security events recorded yet in this store. Logins, failed attempts, CSRF blocks, and saves appear here automatically.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                  {report.events.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/40 bg-background/40 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={cn(
                            'px-1.5 py-0.5 rounded font-mono text-[10px] uppercase',
                            ev.severity === 'high' || ev.severity === 'critical'
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                              : ev.severity === 'medium'
                                ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                                : 'bg-primary/15 text-primary'
                          )}
                        >
                          {ev.type}
                        </span>
                        <span className="text-foreground truncate">{ev.detail}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground font-mono">
                        <span>{ev.actorIpTag}</span>
                        <span>·</span>
                        <span>{new Date(ev.timestamp).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
