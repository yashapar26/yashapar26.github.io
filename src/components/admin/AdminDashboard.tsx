import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Award, BookOpen, Check, Command, ExternalLink, FileText, Folder, Globe, HardDrive,
  LayoutDashboard, LogOut, Mail, Moon, Palette, Settings, ShieldCheck, Sparkles, Sun, User,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Switch } from '@/components/ui/Switch'
import { useTheme } from '@/components/ThemeProvider'
import { BackgroundAurora, THEME_ANIMATION_META } from '@/components/BackgroundAurora'
import { useContent, type SectionKey } from '@/context/ContentContext'
import {
  cloneThemeConfig,
  THEME_PRESETS,
  type ThemePresetId,
} from '@/lib/theme'
import { cn, generateId } from '@/lib/utils'
import { logoutAdmin } from './Login'
import {
  cardSurfaceCls, CommandPalette, SectionHeader, SyncBadge, ToastStack,
  type PaletteCommand, type ToastNotice,
} from './AdminUi'
import { CertsTab, EducationTab, ProjectsTab, SkillsTab } from './CollectionTabs'
import { AboutTab, ContactTab, DataTab, HeroTab, ProfileTab, ResumeTab, SiteTab } from './SectionTabs'
import { AppearanceTab } from './AppearanceTab'
import { SecurityTab } from './SecurityTab'

type Tab =
  | 'overview'
  | 'appearance'
  | 'hero'
  | 'profile'
  | 'about'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'education'
  | 'resume'
  | 'contact'
  | 'site'
  | 'data'
  | 'security'

type NavGroupId = 'studio' | 'identity' | 'portfolio' | 'system'

const navGroups: {
  id: NavGroupId
  group: string
  items: { id: Tab; label: string; icon: typeof Folder }[]
}[] = [
  {
    id: 'studio',
    group: 'Studio',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'appearance', label: 'Website Appearance', icon: Palette },
      { id: 'site', label: 'Site & Visibility', icon: Globe },
    ],
  },
  {
    id: 'identity',
    group: 'Identity',
    items: [
      { id: 'hero', label: 'Hero & Banner', icon: Sparkles },
      { id: 'profile', label: 'Profile & Brand', icon: User },
      { id: 'about', label: 'About & Stats', icon: BookOpen },
    ],
  },
  {
    id: 'portfolio',
    group: 'Portfolio',
    items: [
      { id: 'projects', label: 'Projects', icon: Folder },
      { id: 'skills', label: 'Skills', icon: HardDrive },
      { id: 'certifications', label: 'Certifications', icon: Award },
      { id: 'education', label: 'Education', icon: BookOpen },
      { id: 'resume', label: 'Resume PDF', icon: FileText },
      { id: 'contact', label: 'Contact & Form', icon: Mail },
    ],
  },
  {
    id: 'system',
    group: 'System',
    items: [
      { id: 'security', label: 'Security Overview', icon: ShieldCheck },
      { id: 'data', label: 'Data & Backup', icon: Settings },
    ],
  },
]

const dockItems: { id: Tab; label: string; icon: typeof Folder }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'hero', label: 'Hero', icon: Sparkles },
  { id: 'projects', label: 'Projects', icon: Folder },
  { id: 'skills', label: 'Skills', icon: HardDrive },
  { id: 'certifications', label: 'Certs', icon: Award },
  { id: 'resume', label: 'Resume', icon: FileText },
]

const quickSections: { key: SectionKey; label: string; short: string; tab: Tab }[] = [
  { key: 'about', label: 'About Me', short: 'About', tab: 'about' },
  { key: 'skills', label: 'Technical Skills', short: 'Skills', tab: 'skills' },
  { key: 'projects', label: 'Projects', short: 'Projects', tab: 'projects' },
  { key: 'certifications', label: 'Certifications', short: 'Certs', tab: 'certifications' },
  { key: 'education', label: 'Education', short: 'Education', tab: 'education' },
  { key: 'resume', label: 'Resume', short: 'Resume', tab: 'resume' },
  { key: 'contact', label: 'Contact', short: 'Contact', tab: 'contact' },
]

const QUICK_PRESET_IDS: ThemePresetId[] = [
  'midnight-aurora',
  'apple-pure',
  'obsidian-luxury',
  'cyber-blue',
]

function AdminDashboard() {
  const [tab, setTab] = useState<Tab>('overview')
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [toasts, setToasts] = useState<ToastNotice[]>([])
  const { setTheme, effectiveTheme } = useTheme()
  const c = useContent()
  const isDark = effectiveTheme === 'dark'

  const activeGroup = useMemo(
    () => navGroups.find((g) => g.items.some((item) => item.id === tab)) ?? navGroups[0],
    [tab]
  )

  const notify = useCallback((message: string, undo?: () => void) => {
    const id = generateId()
    setToasts((prev) => [...prev.slice(-3), { id, message, undo }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, undo ? 5000 : 2800)
  }, [])

  // Keyboard shortcut Ctrl+K / Cmd+K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const commands: PaletteCommand[] = useMemo(() => {
    const navCmds: PaletteCommand[] = navGroups.flatMap((g) =>
      g.items.map((item) => ({
        id: `nav-${item.id}`,
        label: `Go to ${item.label}`,
        category: g.group,
        run: () => setTab(item.id),
      }))
    )
    return [
      ...navCmds,
      {
        id: 'act-theme',
        label: isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme',
        category: 'Action',
        run: () => setTheme(isDark ? 'light' : 'dark'),
      },
      {
        id: 'act-sync',
        label: 'Sync Content to Server Now',
        category: 'Action',
        run: () => {
          void c.syncNow().then((ok) => notify(ok ? 'Synced with server' : 'Sync failed'))
        },
      },
      {
        id: 'act-export',
        label: 'Export JSON Backup',
        category: 'Action',
        run: () => {
          c.exportData()
          notify('Exported portfolio-content.json')
        },
      },
      {
        id: 'act-view',
        label: 'View Live Website',
        category: 'Action',
        run: () => {
          window.location.hash = ''
        },
      },
    ]
  }, [c, isDark, notify, setTheme])

  return (
    <div className="relative min-h-screen bg-background text-foreground overflow-x-hidden">
      {c.site.enableAurora && <BackgroundAurora />}

      {/* Top Control Center Header */}
      <header className="sticky top-0 z-30 bg-background/75 backdrop-blur-2xl border-b border-border/50">
        <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setTab('overview')}
              className="h-9 w-9 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-md shadow-primary/25 flex-shrink-0 transition-transform hover:scale-105"
              aria-label="Go to Overview"
            >
              <ShieldCheck className="h-5 w-5 text-white" />
            </button>
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-bold leading-none truncate">
                Portfolio Studio
              </p>
              <p className="text-[11px] text-muted-foreground hidden sm:block mt-0.5 truncate">
                Control Center · {c.profile.name}
              </p>
            </div>
          </div>

          {/* Center Segmented Control Bar (Desktop/Tablet) */}
          <nav
            aria-label="Control Center Categories"
            className="hidden lg:flex items-center gap-1 p-1 rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl shadow-inner"
          >
            {navGroups.map((group) => {
              const isSelected = activeGroup.id === group.id
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => {
                    if (!isSelected) setTab(group.items[0].id)
                  }}
                  className={cn(
                    'px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-150',
                    isSelected
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                  )}
                >
                  {group.group}
                </button>
              )
            })}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-border/60 bg-card/60 hover:bg-muted/70 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <Command className="h-3.5 w-3.5" />
              <span className="hidden xl:inline">Quick Jump</span>
              <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-background/80 border border-border/50">
                Ctrl K
              </kbd>
            </button>

            <SyncBadge />

            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className="h-9 w-9 rounded-xl border border-border/60 bg-card/60 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <Button
              variant="outline"
              size="sm"
              className="h-9 px-3 rounded-xl"
              onClick={() => (window.location.hash = '')}
            >
              <ExternalLink className="h-3.5 w-3.5 sm:mr-1.5" />
              <span className="hidden sm:inline">View Site</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              className="h-9 px-2.5 rounded-xl text-muted-foreground hover:text-destructive"
              onClick={() => {
                logoutAdmin()
                window.location.hash = '#admin'
              }}
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Full-Width Control Center Canvas */}
      <div className="relative z-10 mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 pt-5 pb-28 space-y-5">
        {/* Contextual Glass Sub-Navigation Pill Strip */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Mobile Category Strip */}
          <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto pb-0.5 max-w-full">
            {navGroups.map((group) => {
              const isSelected = activeGroup.id === group.id
              return (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => {
                    if (!isSelected) setTab(group.items[0].id)
                  }}
                  className={cn(
                    'px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all border',
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary shadow-sm'
                      : 'bg-card/70 text-muted-foreground border-border/50 hover:text-foreground'
                  )}
                >
                  {group.group}
                </button>
              )
            })}
          </div>

          {/* Active Category Modules Strip */}
          <div
            role="tablist"
            aria-label={`${activeGroup.group} Modules`}
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5 max-w-full p-1.5 rounded-2xl border border-border/50 bg-card/70 backdrop-blur-xl"
          >
            {activeGroup.items.map((item) => {
              const active = tab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(item.id)}
                  className={cn(
                    'inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap transition-all',
                    active
                      ? 'bg-gradient-to-r from-primary to-accent text-white shadow-md shadow-primary/20'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                  )}
                >
                  <item.icon className="h-3.5 w-3.5 flex-shrink-0" />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>

          <p className="hidden xl:block text-xs text-muted-foreground">
            {activeGroup.group} / <span className="text-foreground font-medium">{activeGroup.items.find((i) => i.id === tab)?.label}</span>
          </p>
        </div>

        {/* Active Panel */}
        <main className="min-w-0">
          {tab === 'overview' && <Overview onGoto={setTab} notify={notify} />}
          {tab === 'appearance' && <AppearanceTab notify={notify} />}
          {tab === 'hero' && <HeroTab notify={notify} />}
          {tab === 'profile' && <ProfileTab notify={notify} />}
          {tab === 'about' && <AboutTab notify={notify} />}
          {tab === 'skills' && <SkillsTab notify={notify} />}
          {tab === 'projects' && <ProjectsTab notify={notify} />}
          {tab === 'certifications' && <CertsTab notify={notify} />}
          {tab === 'education' && <EducationTab notify={notify} />}
          {tab === 'resume' && <ResumeTab notify={notify} />}
          {tab === 'contact' && <ContactTab notify={notify} />}
          {tab === 'site' && <SiteTab notify={notify} />}
          {tab === 'security' && <SecurityTab notify={notify} />}
          {tab === 'data' && <DataTab notify={notify} />}
        </main>
      </div>

      {/* Floating Apple Glass Dock */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[calc(100vw-24px)]">
        <nav
          aria-label="Quick Studio Dock"
          className="flex items-center gap-1 sm:gap-1.5 px-2.5 py-2 rounded-[24px] border border-border/60 bg-card/85 backdrop-blur-2xl shadow-2xl shadow-black/30 overflow-x-auto"
        >
          {dockItems.map((item) => {
            const isActive = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                title={item.label}
                aria-label={item.label}
                className={cn(
                  'group relative flex flex-col items-center justify-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-2xl transition-all duration-200 flex-shrink-0 hover:-translate-y-1 hover:scale-105',
                  isActive
                    ? 'bg-gradient-to-br from-primary/25 to-accent/20 text-foreground border border-primary/40 shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/60 border border-transparent'
                )}
              >
                <span
                  className={cn(
                    'h-7 w-7 sm:h-8 sm:w-8 rounded-xl flex items-center justify-center transition-colors',
                    isActive
                      ? 'bg-gradient-to-br from-primary to-accent text-white shadow-md shadow-primary/25'
                      : 'bg-secondary/85 text-muted-foreground group-hover:text-foreground'
                  )}
                >
                  <item.icon className="h-4 w-4" />
                </span>
                <span className="text-[10px] font-semibold leading-none hidden sm:block">
                  {item.label}
                </span>
                {isActive && (
                  <span className="h-1 w-1 rounded-full bg-primary sm:hidden" />
                )}
              </button>
            )
          })}

          <div className="h-8 w-px bg-border/60 mx-0.5 flex-shrink-0" aria-hidden="true" />

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            title="All Tabs & Commands (Ctrl+K)"
            aria-label="Open Command Palette"
            className="group flex flex-col items-center justify-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-2xl text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all duration-200 flex-shrink-0 hover:-translate-y-1 hover:scale-105 border border-transparent"
          >
            <span className="h-7 w-7 sm:h-8 sm:w-8 rounded-xl bg-secondary/85 flex items-center justify-center group-hover:text-primary transition-colors">
              <Command className="h-4 w-4" />
            </span>
            <span className="text-[10px] font-semibold leading-none hidden sm:block">
              All Tabs
            </span>
          </button>
        </nav>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} commands={commands} />
      <ToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  )
}

/* ---------- Control Center Overview ---------- */

function Overview({ onGoto, notify }: { onGoto: (t: Tab) => void; notify: (msg: string) => void }) {
  const c = useContent()
  const { publishedTheme, publishTheme } = useTheme()
  const [applyingPreset, setApplyingPreset] = useState<ThemePresetId | null>(null)

  const featuredCount = c.projects.filter((p) => p.featured).length
  const visibleCount = Object.values(c.sections.visibility).filter(Boolean).length

  const activePresetDef =
    THEME_PRESETS.find((p) => p.id === publishedTheme.presetId) ?? THEME_PRESETS[0]
  const quickPresets = THEME_PRESETS.filter((p) => QUICK_PRESET_IDS.includes(p.id))

  const handleQuickPreset = async (presetId: ThemePresetId) => {
    const target = THEME_PRESETS.find((p) => p.id === presetId)
    if (!target) return
    setApplyingPreset(presetId)
    const next = cloneThemeConfig(target.config)
    next.appearance.backgroundEffects = publishedTheme.appearance.backgroundEffects
    const res = await publishTheme(next)
    setApplyingPreset(null)
    if (res.ok) {
      notify(`Applied "${target.name}" live`)
    } else {
      notify(res.error || 'Could not apply theme')
    }
  }

  const bgAnimEnabled = c.site.enableAurora && publishedTheme.appearance.backgroundEffects
  const activeAnimMeta = THEME_ANIMATION_META[publishedTheme.presetId] ?? THEME_ANIMATION_META.custom

  const handleToggleBgAnim = async (nextOn: boolean) => {
    if (nextOn && !c.site.enableAurora) {
      c.updateSite({ enableAurora: true })
    }
    const next = cloneThemeConfig(publishedTheme)
    next.appearance.backgroundEffects = nextOn
    const res = await publishTheme(next)
    if (res.ok) {
      notify(`Background animation ${nextOn ? 'enabled' : 'turned off'}`)
    } else {
      notify(res.error || 'Could not update background animation')
    }
  }

  const kpis: { label: string; value: string | number; sub: string; tab: Tab }[] = [
    { label: 'Projects', value: c.projects.length, sub: `${featuredCount} featured`, tab: 'projects' },
    { label: 'Skills', value: c.skills.length, sub: '6 domains', tab: 'skills' },
    { label: 'Certifications', value: c.certifications.length, sub: c.sections.showCertMeta ? 'Meta on' : 'Clean cards', tab: 'certifications' },
    { label: 'Sections', value: `${visibleCount}/7`, sub: 'Live routes', tab: 'site' },
  ]

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Control Center"
        description="Manage portfolio content, section visibility, and live theme styling from one unified workspace."
        extra={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="h-9 rounded-xl" onClick={() => onGoto('hero')}>
              <Sparkles className="h-3.5 w-3.5 mr-1.5 text-primary" /> Edit Hero
            </Button>
            <Button size="sm" className="h-9 rounded-xl" onClick={() => onGoto('appearance')}>
              <Palette className="h-3.5 w-3.5 mr-1.5" /> Appearance
            </Button>
          </div>
        }
      />

      {/* Row 1: Identity Control Tile + Instant Theme & Backdrop Tile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Identity & KPIs Tile */}
        <Card className={cn(cardSurfaceCls, 'lg:col-span-7 overflow-hidden relative')}>
          <div className="h-1 w-full bg-gradient-to-r from-primary via-accent to-primary" />
          <CardContent className="p-5 sm:p-6 flex flex-col justify-between gap-5 h-full">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center overflow-hidden ring-2 ring-primary/30 flex-shrink-0">
                {c.profile.photo ? (
                  <img src={c.profile.photo} alt={c.profile.name} className="h-full w-full object-cover" />
                ) : (
                  <span className="text-lg font-bold text-white">{c.site.brandMark}</span>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-lg font-bold truncate">{c.profile.name}</p>
                  {c.hero.availableBadge && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 text-[11px] font-semibold">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      {c.hero.availableLabel}
                    </span>
                  )}
                </div>
                <p className="text-sm text-muted-foreground truncate mt-0.5">{c.profile.title}</p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {c.hero.typewriterRoles.slice(0, 3).map((role) => (
                    <span
                      key={role}
                      className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[11px] font-medium"
                    >
                      {role}
                    </span>
                  ))}
                </div>
              </div>
              <Button variant="outline" size="sm" className="h-9 rounded-xl flex-shrink-0" onClick={() => onGoto('profile')}>
                <User className="h-3.5 w-3.5 mr-1.5" /> Edit Profile
              </Button>
            </div>

            {/* Inset KPI Wells */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {kpis.map((k) => (
                <button
                  key={k.label}
                  type="button"
                  onClick={() => onGoto(k.tab)}
                  className="text-left group rounded-2xl border border-border/50 bg-secondary/70 hover:bg-secondary hover:border-primary/40 p-3.5 transition-all"
                >
                  <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    {k.label}
                  </p>
                  <p className="text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent mt-0.5">
                    {k.value}
                  </p>
                  <p className="text-[11px] text-muted-foreground mt-0.5 group-hover:text-primary transition-colors">
                    {k.sub}
                  </p>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Quick Theme Control Tile */}
        <Card className={cn(cardSurfaceCls, 'lg:col-span-5')}>
          <CardContent className="p-5 sm:p-6 flex flex-col justify-between gap-4 h-full">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Quick Theme Switcher
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-base font-bold">
                    {publishedTheme.presetId === 'custom' ? 'Custom Theme' : activePresetDef.name}
                  </p>
                  <div className="flex items-center gap-1">
                    {[
                      publishedTheme.colors.mainBg,
                      publishedTheme.colors.primary,
                      publishedTheme.colors.secondary,
                      publishedTheme.colors.highlight,
                    ].map((hex, idx) => (
                      <span
                        key={`${hex}-${idx}`}
                        className="h-3 w-3 rounded-full border border-white/20"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>
                <p className="text-xs text-primary mt-0.5 font-mono">
                  Background: {publishedTheme.colors.mainBg}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-3 rounded-xl text-xs"
                onClick={() => onGoto('appearance')}
              >
                All 12 Themes
              </Button>
            </div>

            {/* Background Animation On/Off Control */}
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-border/50 bg-secondary/70 px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">Background Animation</p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {bgAnimEnabled ? `On · ${activeAnimMeta.name}` : 'Off · Static theme canvas'}
                </p>
              </div>
              <Switch
                aria-label="Toggle Background Animation"
                checked={bgAnimEnabled}
                onCheckedChange={(val) => void handleToggleBgAnim(val)}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {quickPresets.map((preset) => {
                const isSelected = publishedTheme.presetId === preset.id
                const isBusy = applyingPreset === preset.id
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={applyingPreset !== null}
                    onClick={() => void handleQuickPreset(preset.id)}
                    className={cn(
                      'text-left rounded-2xl border p-3 transition-all',
                      isSelected
                        ? 'border-primary/60 bg-primary/15 shadow-sm'
                        : 'border-border/50 bg-secondary/70 hover:bg-secondary hover:border-primary/35'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold truncate">{preset.name}</span>
                      {isSelected ? (
                        <Check className="h-3.5 w-3.5 text-primary flex-shrink-0" />
                      ) : (
                        <span
                          className="h-2.5 w-2.5 rounded-full flex-shrink-0 border border-white/20"
                          style={{ backgroundColor: preset.config.colors.mainBg }}
                        />
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5 truncate">
                      {isBusy ? 'Applying…' : isSelected ? 'Active live' : 'Click to apply'}
                    </p>
                  </button>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Live Section Modules Control Board */}
      <Card className={cardSurfaceCls}>
        <CardContent className="p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-sm font-bold">Live Section Switchboard</h3>
              <p className="text-xs text-muted-foreground">
                Toggle any portfolio section on or off immediately, or click a module name to edit its content.
              </p>
            </div>
            <span className="text-xs font-medium text-primary">
              {visibleCount} of 7 sections active
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2.5">
            {quickSections.map((sec) => {
              const enabled = c.sections.visibility[sec.key]
              return (
                <div
                  key={sec.key}
                  className={cn(
                    'flex items-center justify-between gap-2 px-3.5 py-3 rounded-2xl border transition-colors',
                    enabled
                      ? 'border-border/60 bg-secondary/75'
                      : 'border-border/40 bg-secondary/35 opacity-70'
                  )}
                >
                  <button
                    type="button"
                    onClick={() => onGoto(sec.tab)}
                    className="text-xs sm:text-sm font-semibold hover:text-primary transition-colors text-left truncate"
                    title={`Edit ${sec.label}`}
                  >
                    <span className="xl:hidden">{sec.label}</span>
                    <span className="hidden xl:inline">{sec.short}</span>
                  </button>
                  <Switch
                    checked={enabled}
                    onCheckedChange={(val) => {
                      c.updateSections({
                        visibility: { ...c.sections.visibility, [sec.key]: val },
                      })
                      notify(`${sec.label} ${val ? 'enabled' : 'hidden'}`)
                    }}
                  />
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Row 3: Real-Time Sync & Studio Utilities Bar */}
      <Card className={cardSurfaceCls}>
        <CardContent className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1 text-xs sm:text-sm text-muted-foreground">
            <p className="font-semibold text-foreground">Real-Time Sync &amp; Recovery</p>
            <p>
              Edits save instantaneously and sync to{' '}
              <code className="px-1.5 py-0.5 rounded bg-muted text-xs">/api/content</code>. Delete actions include a 5-second{' '}
              <strong>Undo</strong> toast, and <kbd className="px-1.5 py-0.5 rounded bg-background border border-border/60 text-xs">Ctrl+K</kbd> opens quick jump anywhere.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            <Button variant="outline" size="sm" className="h-9 rounded-xl" onClick={() => onGoto('about')}>
              About &amp; Stats
            </Button>
            <Button variant="outline" size="sm" className="h-9 rounded-xl" onClick={() => onGoto('education')}>
              Education
            </Button>
            <Button variant="outline" size="sm" className="h-9 rounded-xl" onClick={() => onGoto('data')}>
              Backup JSON
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default AdminDashboard
