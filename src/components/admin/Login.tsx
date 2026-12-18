import { useState } from 'react'
import {
  ArrowLeft, ChevronDown, Eye, EyeOff, Globe, KeyRound, Lock, LogIn, Mail, ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card'
import { getApiBaseUrl, setCustomApiBaseUrl } from '@/lib/apiBase'
import { getAdminSyncToken, isAdminAuthed, isMfaServerEnabled, loginAdmin, logoutAdmin } from '@/lib/adminAuth'

export { getAdminSyncToken, isAdminAuthed, loginAdmin, logoutAdmin }

export function Login({ onLogin }: { onLogin: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [totp, setTotp] = useState('')
  const [mfaPrompt, setMfaPrompt] = useState(() => isMfaServerEnabled())
  const [showPass, setShowPass] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(() => Boolean(getApiBaseUrl()))
  const [syncToken, setSyncToken] = useState('')
  const [apiBaseInput, setApiBaseInput] = useState(() => getApiBaseUrl())
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (submitting) return
    setErrorMsg(null)

    if (apiBaseInput.trim() !== getApiBaseUrl()) {
      const saved = setCustomApiBaseUrl(apiBaseInput)
      if (!saved.ok) {
        setErrorMsg(saved.error || 'Invalid Backend API URL.')
        return
      }
    }

    setSubmitting(true)
    const result = await loginAdmin(email, password, syncToken, totp)
    setSubmitting(false)
    if (result.status === 'ok') {
      onLogin()
      return
    }
    if (result.status === 'mfa_required') {
      setMfaPrompt(true)
      setErrorMsg(result.message || 'Enter the 6-digit authenticator code to finish signing in.')
      return
    }
    if (result.status === 'locked') {
      setErrorMsg(result.message || 'Too many failed attempts. Please wait before retrying.')
      return
    }
    if (result.status === 'no_backend') {
      setShowAdvanced(true)
      setErrorMsg(
        result.message ||
          'No API backend connected here. Deploy the included api/ folder (e.g. on Vercel) and paste its HTTPS URL below.'
      )
      return
    }
    if (result.status === 'unconfigured') {
      setErrorMsg('Server authentication is not configured. Set ADMIN_PASSWORD_HASH or ADMIN_PASSWORD on the API host.')
    } else if (result.status === 'network') {
      setErrorMsg('Unable to reach authentication server. Verify the Backend API URL or try again.')
    } else {
      setErrorMsg('Invalid email or passcode. Check your credentials and try again.')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <Card className="w-full max-w-md border-border/50 bg-card/85 backdrop-blur-xl shadow-2xl shadow-primary/10 overflow-hidden relative">
        <div className="h-1 w-full bg-gradient-to-r from-primary via-accent to-primary" />
        <CardHeader className="text-center pb-4 pt-8">
          <div className="mx-auto mb-4 h-14 w-14 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg shadow-primary/25">
            <Sparkles className="h-7 w-7 text-white" />
          </div>
          <CardTitle className="text-2xl font-bold tracking-tight">Portfolio Studio</CardTitle>
          <CardDescription className="text-sm">
            Sign in to customize every section of your live website
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-8 px-6 sm:px-8">
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Admin Email
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="yash.apar@aecc.ac.in"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (errorMsg) setErrorMsg(null)
                  }}
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-border/60 bg-background/70 text-foreground text-sm outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all"
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                Passcode
              </label>
              <div className="relative">
                <Lock className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="admin-password"
                  type={showPass ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Enter admin passcode"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    if (errorMsg) setErrorMsg(null)
                  }}
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-border/60 bg-background/70 text-foreground text-sm outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPass ? 'Hide passcode' : 'Show passcode'}
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {(mfaPrompt || totp.length > 0) && (
              <div>
                <label htmlFor="admin-totp" className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                  Authenticator Code (TOTP)
                </label>
                <div className="relative">
                  <ShieldCheck className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-primary" />
                  <input
                    id="admin-totp"
                    type="text"
                    inputMode="numeric"
                    pattern="\d{6}"
                    maxLength={6}
                    autoComplete="one-time-code"
                    placeholder="6-digit code"
                    value={totp}
                    onChange={(e) => {
                      setTotp(e.target.value.replace(/\D/g, '').slice(0, 6))
                      if (errorMsg) setErrorMsg(null)
                    }}
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-primary/40 bg-background/70 text-foreground text-sm font-mono tracking-[0.25em] outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAdvanced ? 'rotate-180' : ''}`} />
                Backend API URL &amp; token
              </button>
              {!mfaPrompt && (
                <button
                  type="button"
                  onClick={() => setMfaPrompt(true)}
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  Have a 2FA code?
                </button>
              )}
            </div>

            {showAdvanced && (
              <div className="space-y-2.5">
                <div className="relative">
                  <Globe className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="url"
                    placeholder="Backend API URL (e.g. https://your-api.vercel.app)"
                    value={apiBaseInput}
                    onChange={(e) => setApiBaseInput(e.target.value)}
                    className="w-full pl-10 pr-3 py-2 rounded-xl border border-border/60 bg-background/70 text-foreground text-xs outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
                <div className="relative">
                  <KeyRound className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="password"
                    placeholder="Optional CONTENT_ADMIN_TOKEN if set"
                    value={syncToken}
                    onChange={(e) => setSyncToken(e.target.value)}
                    className="w-full pl-10 pr-3 py-2 rounded-xl border border-border/60 bg-background/70 text-foreground text-xs outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-medium text-red-500">
                {errorMsg}
              </div>
            )}

            <Button type="submit" variant="default" className="w-full" disabled={submitting}>
              <LogIn className="mr-2 h-4 w-4" />
              {submitting ? 'Signing in…' : 'Enter Studio'}
            </Button>
          </form>

          <button
            type="button"
            onClick={() => {
              window.location.hash = ''
            }}
            className="mt-5 w-full inline-flex items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to portfolio
          </button>
        </CardContent>
      </Card>
    </div>
  )
}
