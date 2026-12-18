import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { apiUrl, getApiCredentialsMode, hasApiEndpoint } from '@/lib/apiBase'
import { getAdminMutationHeaders, isAdminAuthed } from '@/lib/adminAuth'
import {
  applyThemeToDocument,
  cloneThemeConfig,
  DEFAULT_THEME,
  isLightHex,
  loadCachedThemeRecord,
  saveCachedThemeRecord,
  type PersistedThemeRecord,
  type ThemeConfig,
} from '@/lib/theme'

export type Theme = 'dark' | 'light' | 'system'

const STORAGE_KEY = 'portfolio-theme'

export function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'system'
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored === 'dark' || stored === 'light') {
    return stored as Theme
  }
  return 'system'
}

export function getEffectiveTheme(theme: Theme, publishedTheme?: ThemeConfig): 'dark' | 'light' {
  if (theme === 'dark' || theme === 'light') return theme
  if (publishedTheme) {
    return isLightHex(publishedTheme.colors.mainBg) ? 'light' : 'dark'
  }
  if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light'
  }
  return 'dark'
}

export interface ThemeSyncStatus {
  state: 'idle' | 'loading' | 'saving' | 'ok' | 'error'
  message: string
}

interface ThemeContextType {
  theme: Theme
  setTheme: (theme: Theme) => void
  effectiveTheme: 'dark' | 'light'
  publishedTheme: ThemeConfig
  draftTheme: ThemeConfig | null
  updatedAt: string | null
  syncStatus: ThemeSyncStatus
  saveThemeDraft: (config: ThemeConfig) => Promise<{ ok: boolean; error?: string }>
  publishTheme: (config: ThemeConfig) => Promise<{ ok: boolean; error?: string }>
  resetThemeToDefault: () => Promise<{ ok: boolean; error?: string }>
  refreshAdminTheme: () => Promise<void>
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined)

function getInitialRecord(): PersistedThemeRecord {
  if (typeof window === 'undefined') {
    return { published: cloneThemeConfig(DEFAULT_THEME), draft: null, updatedAt: '' }
  }
  const cached = loadCachedThemeRecord()
  if (cached) return cached
  return {
    published: cloneThemeConfig(DEFAULT_THEME),
    draft: null,
    updatedAt: '',
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(getInitialTheme)
  const [record, setRecord] = useState<PersistedThemeRecord>(getInitialRecord)
  const [syncStatus, setSyncStatus] = useState<ThemeSyncStatus>({ state: 'idle', message: '' })

  const effectiveTheme = getEffectiveTheme(theme, record.published)

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // ignore
    }
  }, [])

  // Apply published theme + polarity override whenever publishedTheme or user dark/light choice changes
  useEffect(() => {
    const polarity = theme === 'system' ? undefined : theme
    applyThemeToDocument(record.published, polarity)
  }, [record.published, theme])

  // Public pull on mount: visitors always receive published theme (never drafts)
  useEffect(() => {
    if (!hasApiEndpoint()) return
    let cancelled = false
    fetch(apiUrl('/api/theme'))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((data: { published?: ThemeConfig | null; updatedAt?: string | null }) => {
        if (cancelled || !data || !data.published) return
        setRecord((prev) => {
          const next: PersistedThemeRecord = {
            published: data.published as ThemeConfig,
            draft: prev.draft,
            updatedAt: data.updatedAt || prev.updatedAt || new Date().toISOString(),
          }
          saveCachedThemeRecord(next)
          return next
        })
      })
      .catch(() => {
        // offline or unconfigured backend — local cached / Midnight Aurora fallback remains active
      })
    return () => {
      cancelled = true
    }
  }, [])

  const refreshAdminTheme = useCallback(async () => {
    if (!isAdminAuthed()) return
    setSyncStatus({ state: 'loading', message: 'Loading theme state…' })
    try {
      const headers = getAdminMutationHeaders()
      const res = await fetch(apiUrl('/api/theme?scope=admin'), {
        headers,
        credentials: getApiCredentialsMode(),
      })
      if (!res.ok) {
        setSyncStatus({ state: 'error', message: `Failed to fetch admin theme (${res.status})` })
        return
      }
      const data = (await res.json()) as { record?: PersistedThemeRecord | null }
      if (data.record) {
        setRecord(data.record)
        saveCachedThemeRecord(data.record)
      }
      setSyncStatus({ state: 'ok', message: 'Synced with server' })
    } catch {
      setSyncStatus({ state: 'error', message: 'Server unreachable — using local theme' })
    }
  }, [])

  useEffect(() => {
    if (isAdminAuthed()) {
      void refreshAdminTheme()
    }
    const onAuth = () => {
      if (isAdminAuthed()) {
        void refreshAdminTheme()
      }
    }
    window.addEventListener('portfolio-auth-changed', onAuth)
    return () => window.removeEventListener('portfolio-auth-changed', onAuth)
  }, [refreshAdminTheme])

  const mutateTheme = useCallback(
    async (
      action: 'save_draft' | 'publish' | 'reset',
      config?: ThemeConfig
    ): Promise<{ ok: boolean; error?: string }> => {
      setSyncStatus({
        state: 'saving',
        message: action === 'publish' ? 'Publishing theme…' : action === 'reset' ? 'Resetting theme…' : 'Saving draft…',
      })

      try {
        const headers = getAdminMutationHeaders({ 'Content-Type': 'application/json' })

        const res = await fetch(apiUrl('/api/theme'), {
          method: 'PUT',
          headers,
          credentials: getApiCredentialsMode(),
          body: JSON.stringify({ action, theme: config }),
        })

        const payload = (await res.json().catch(() => ({}))) as {
          ok?: boolean
          error?: string
          record?: PersistedThemeRecord
        }

        if (!res.ok) {
          const errMsg = payload.error || `Request rejected (${res.status})`
          setSyncStatus({ state: 'error', message: errMsg })
          return { ok: false, error: errMsg }
        }

        if (payload.record) {
          setRecord(payload.record)
          saveCachedThemeRecord(payload.record)
          if (action === 'publish' || action === 'reset') {
            // Reset explicit user polarity toggle when admin publishes/resets theme so site renders published polarity
            setThemeState('system')
            try {
              localStorage.removeItem(STORAGE_KEY)
            } catch {
              // ignore
            }
          }
        }
        setSyncStatus({
          state: 'ok',
          message: action === 'publish' ? 'Theme published live' : action === 'reset' ? 'Reset to Midnight Aurora' : 'Draft saved',
        })
        return { ok: true }
      } catch {
        setSyncStatus({ state: 'error', message: 'Network error communicating with /api/theme' })
        return { ok: false, error: 'Network error communicating with server.' }
      }
    },
    []
  )

  const saveThemeDraft = useCallback(
    (config: ThemeConfig) => mutateTheme('save_draft', config),
    [mutateTheme]
  )
  const publishTheme = useCallback(
    (config: ThemeConfig) => mutateTheme('publish', config),
    [mutateTheme]
  )
  const resetThemeToDefault = useCallback(
    () => mutateTheme('reset'),
    [mutateTheme]
  )

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        effectiveTheme,
        publishedTheme: record.published,
        draftTheme: record.draft,
        updatedAt: record.updatedAt || null,
        syncStatus,
        saveThemeDraft,
        publishTheme,
        resetThemeToDefault,
        refreshAdminTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}
