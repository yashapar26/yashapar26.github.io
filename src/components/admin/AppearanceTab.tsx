import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle, Check, CheckCircle2, ChevronDown, Download, Eye, Laptop, Monitor, Palette,
  RotateCcw, Save, Send, ShieldAlert, Smartphone, Sparkles, Star, Upload, X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Switch } from '@/components/ui/Switch'
import { useTheme } from '@/components/ThemeProvider'
import { THEME_ANIMATION_META, ThemeAnimatedBackdrop } from '@/components/BackgroundAurora'
import {
  ALLOWED_ANIMATIONS,
  ALLOWED_BORDER_STYLES,
  ALLOWED_BUTTON_RADII,
  ALLOWED_CARD_RADII,
  ALLOWED_FONTS,
  ALLOWED_GRADIENTS,
  ALLOWED_SHADOWS,
  applyThemeVarsToElement,
  cloneThemeConfig,
  contrastRatio,
  createCustomPresetFromConfig,
  DEFAULT_APPEARANCE,
  DEFAULT_THEME,
  getThemeCssVars,
  isValidHexColor,
  THEME_PRESETS,
  validateThemeStrict,
  type BorderStyleOption,
  type ButtonRadiusOption,
  type CardRadiusOption,
  type AnimationIntensityOption,
  type GradientIntensityOption,
  type ShadowIntensityOption,
  type ThemeAppearance,
  type ThemeColors,
  type ThemeConfig,
  type ThemeFontFamily,
} from '@/lib/theme'
import { cn } from '@/lib/utils'
import { cardSurfaceCls, labelCls, SectionHeader } from './AdminUi'

type NotifyFn = (message: string, undo?: () => void) => void

const IOS_PRESET_IDS = new Set([
  'ios26-glass-light',
  'ios26-glass-dark',
  'ios18-iridescence',
  'apple-intelligence',
  'ios-astronomy',
  'ios-weather',
  'iphone-titanium',
  'ios-standby-night',
])

const COLOR_FIELDS: { key: keyof ThemeColors; label: string; hint: string }[] = [
  { key: 'mainBg', label: 'Main Background', hint: 'Primary canvas behind Hero & odd sections' },
  { key: 'sectionBg', label: 'Section Background', hint: 'Alternating sections (About, Projects, Certs, Resume)' },
  { key: 'cardBg', label: 'Card Background', hint: 'Surface color for project, skill & credential cards' },
  { key: 'primary', label: 'Primary Accent', hint: 'Main buttons, links, active tabs & rings' },
  { key: 'secondary', label: 'Secondary Accent', hint: 'Secondary gradients, highlights & badges' },
  { key: 'highlight', label: 'Special Highlight', hint: 'Accent glow gradients, typewriter & rim lines' },
  { key: 'textPrimary', label: 'Primary Text', hint: 'Headings & main body copy' },
  { key: 'textSecondary', label: 'Secondary Text', hint: 'Muted descriptions, labels & captions' },
  { key: 'border', label: 'Border Colour', hint: 'Dividers, card outlines & input frames' },
]

function themeEquals(a: ThemeConfig | null | undefined, b: ThemeConfig | null | undefined): boolean {
  if (!a || !b) return false
  return JSON.stringify(a) === JSON.stringify(b)
}

function getPresetDefaultColor(presetId: ThemeConfig['presetId'], key: keyof ThemeColors): string {
  const found = THEME_PRESETS.find((p) => p.id === presetId)
  return found ? found.config.colors[key] : DEFAULT_THEME.colors[key]
}

export function AppearanceTab({ notify }: { notify: NotifyFn }) {
  const {
    publishedTheme,
    draftTheme,
    updatedAt,
    syncStatus,
    saveThemeDraft,
    publishTheme,
    resetThemeToDefault,
  } = useTheme()

  const baselineSaved = useMemo(
    () => cloneThemeConfig(draftTheme || publishedTheme),
    [draftTheme, publishedTheme]
  )

  const [working, setWorking] = useState<ThemeConfig>(baselineSaved)
  const [hexInputs, setHexInputs] = useState<Record<keyof ThemeColors, string>>(baselineSaved.colors)
  const [hexErrors, setHexErrors] = useState<Partial<Record<keyof ThemeColors, string>>>({})
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop')
  const [confirmModal, setConfirmModal] = useState<'publish' | 'reset' | null>(null)
  const [busyAction, setBusyAction] = useState<'draft' | 'publish' | 'reset' | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [openSections, setOpenSections] = useState({
    presets: true,
    colors: false,
    controls: false,
  })
  const [presetFilter, setPresetFilter] = useState<'all' | 'ios' | 'favorites'>('all')
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('portfolio-theme-favorites-v1')
      const parsed = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []
    } catch {
      return []
    }
  })
  const toggleFavorite = (presetId: string) => {
    setFavorites((prev) => {
      const next = prev.includes(presetId) ? prev.filter((id) => id !== presetId) : [...prev, presetId]
      try {
        localStorage.setItem('portfolio-theme-favorites-v1', JSON.stringify(next))
      } catch {
        // ignore storage error
      }
      return next
    })
  }
  const visiblePresets = useMemo(() => {
    if (presetFilter === 'ios') {
      return THEME_PRESETS.filter((p) => IOS_PRESET_IDS.has(p.id))
    }
    if (presetFilter === 'favorites') {
      return THEME_PRESETS.filter((p) => favorites.includes(p.id))
    }
    return THEME_PRESETS
  }, [favorites, presetFilter])
  const toggleSection = (key: keyof typeof openSections) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }))
  const importInputRef = useRef<HTMLInputElement>(null)

  // Keep working draft hydrated when server draft/published first arrives if user hasn't made unsaved local edits
  const prevBaselineRef = useRef<string>(JSON.stringify(baselineSaved))
  useEffect(() => {
    const nextStr = JSON.stringify(baselineSaved)
    if (nextStr !== prevBaselineRef.current) {
      prevBaselineRef.current = nextStr
      setWorking(cloneThemeConfig(baselineSaved))
      setHexInputs({ ...baselineSaved.colors })
      setHexErrors({})
    }
  }, [baselineSaved])

  const hasHexErrors = Object.values(hexErrors).some(Boolean)
  const hasUnsavedChanges = !themeEquals(working, baselineSaved)
  const differsFromPublished = !themeEquals(working, publishedTheme)
  const hasSavedDraftOnly = Boolean(draftTheme && !themeEquals(draftTheme, publishedTheme))

  const contrastPrimaryMain = contrastRatio(working.colors.textPrimary, working.colors.mainBg)
  const contrastPrimaryCard = contrastRatio(working.colors.textPrimary, working.colors.cardBg)
  const contrastSecondaryCard = contrastRatio(working.colors.textSecondary, working.colors.cardBg)
  const lowContrastWarning =
    contrastPrimaryMain < 4.5 || contrastPrimaryCard < 4.5 || contrastSecondaryCard < 3.0

  const selectPreset = (presetId: ThemeConfig['presetId']) => {
    const found = THEME_PRESETS.find((p) => p.id === presetId)
    if (!found) return
    const next = cloneThemeConfig(found.config)
    next.appearance.backgroundEffects = working.appearance.backgroundEffects
    setWorking(next)
    setHexInputs({ ...next.colors })
    setHexErrors({})
    setImportError(null)
  }

  const updateColorPicker = (key: keyof ThemeColors, value: string) => {
    const upper = value.toUpperCase()
    setHexInputs((prev) => ({ ...prev, [key]: upper }))
    if (!isValidHexColor(upper)) {
      setHexErrors((prev) => ({ ...prev, [key]: 'Enter valid #RRGGBB' }))
      return
    }
    setHexErrors((prev) => {
      const next = { ...prev }
      delete next[key]
      return next
    })
    setWorking((prev) => createCustomPresetFromConfig(prev, { [key]: upper }))
  }

  const updateHexText = (key: keyof ThemeColors, raw: string) => {
    const formatted = raw.startsWith('#') ? raw : raw ? `#${raw}` : ''
    setHexInputs((prev) => ({ ...prev, [key]: formatted }))
    if (!isValidHexColor(formatted)) {
      setHexErrors((prev) => ({ ...prev, [key]: 'Must be 6-digit #RRGGBB hex' }))
      return
    }
    const upper = formatted.toUpperCase()
    setHexErrors((prev) => {
      const next = { ...prev }
      delete next[key]
      return next
    })
    setWorking((prev) => createCustomPresetFromConfig(prev, { [key]: upper }))
  }

  const resetSingleColor = (key: keyof ThemeColors) => {
    const def = getPresetDefaultColor(working.presetId, key)
    updateColorPicker(key, def)
  }

  const updateAppearance = <K extends keyof ThemeAppearance>(key: K, val: ThemeAppearance[K]) => {
    setWorking((prev) => ({
      ...prev,
      appearance: {
        ...prev.appearance,
        [key]: val,
      },
    }))
  }

  const handleSaveDraft = async () => {
    if (hasHexErrors) {
      notify('Fix invalid HEX color values before saving draft')
      return
    }
    setBusyAction('draft')
    const res = await saveThemeDraft(working)
    setBusyAction(null)
    if (res.ok) {
      notify('Theme draft saved (public website unchanged)')
    } else {
      notify(res.error || 'Failed to save draft')
    }
  }

  const handleConfirmPublish = async () => {
    if (hasHexErrors) {
      setConfirmModal(null)
      notify('Fix invalid HEX color values before publishing')
      return
    }
    setBusyAction('publish')
    const res = await publishTheme(working)
    setBusyAction(null)
    setConfirmModal(null)
    if (res.ok) {
      notify(`Published "${working.name}" live across the public website`)
    } else {
      notify(res.error || 'Failed to publish theme')
    }
  }

  const handleConfirmReset = async () => {
    setBusyAction('reset')
    const res = await resetThemeToDefault()
    setBusyAction(null)
    setConfirmModal(null)
    if (res.ok) {
      const def = cloneThemeConfig(DEFAULT_THEME)
      setWorking(def)
      setHexInputs({ ...def.colors })
      setHexErrors({})
      notify('Restored Midnight Aurora default theme live')
    } else {
      notify(res.error || 'Failed to reset theme')
    }
  }

  const handleDiscard = () => {
    const reverted = cloneThemeConfig(baselineSaved)
    setWorking(reverted)
    setHexInputs({ ...reverted.colors })
    setHexErrors({})
    setImportError(null)
    notify('Discarded unsaved edits and restored last saved configuration')
  }

  const handleExport = () => {
    const exportPayload = {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      theme: working,
    }
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `theme-${working.presetId}-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
    notify(`Exported "${working.name}" theme JSON`)
  }

  const handleImportFile = (file: File) => {
    setImportError(null)
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '')) as Record<string, unknown>
        const candidate = parsed && typeof parsed === 'object' && parsed.theme ? parsed.theme : parsed
        const check = validateThemeStrict(candidate)
        if (!check.ok) {
          setImportError(check.error)
          return
        }
        setWorking(check.config)
        setHexInputs({ ...check.config.colors })
        setHexErrors({})
        notify(`Imported "${check.config.name}" into preview draft`)
      } catch {
        setImportError('Invalid JSON file. Could not parse theme configuration.')
      }
    }
    reader.readAsText(file)
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Theme & Appearance Management"
        description="Design, preview, save drafts, and publish live color palettes, typography, and surface controls across your entire portfolio."
        extra={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              className="h-9 px-3"
              onClick={handleSaveDraft}
              disabled={busyAction !== null || hasHexErrors}
            >
              <Save className="h-3.5 w-3.5 mr-1.5" />
              {busyAction === 'draft' ? 'Saving…' : 'Save Draft'}
            </Button>
            <Button
              size="sm"
              variant="default"
              className="h-9 px-4"
              onClick={() => setConfirmModal('publish')}
              disabled={busyAction !== null || hasHexErrors}
            >
              <Send className="h-3.5 w-3.5 mr-1.5" />
              {busyAction === 'publish' ? 'Publishing…' : 'Publish Theme'}
            </Button>
          </div>
        }
      />

      {/* Status & Persistence Banner */}
      <Card className={cn(cardSurfaceCls, 'border-primary/25')}>
        <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/25 font-semibold">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Published Live: {publishedTheme.name}
            </span>

            {hasUnsavedChanges ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/25 font-semibold">
                <Sparkles className="h-3.5 w-3.5" />
                Previewing Unsaved Changes ({working.name})
              </span>
            ) : hasSavedDraftOnly ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/25 font-semibold">
                <Eye className="h-3.5 w-3.5" />
                Saved Draft Ready ({working.name})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-muted/60 text-muted-foreground border border-border/50 font-medium">
                Preview matches Published Site
              </span>
            )}

            {updatedAt && (
              <span className="text-muted-foreground">
                Updated: {new Date(updatedAt).toLocaleString()}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {syncStatus.state === 'error' && (
              <span className="text-xs text-red-500 font-medium flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 flex-shrink-0" />
                {syncStatus.message}
              </span>
            )}
            <div className="flex items-center gap-2.5 rounded-xl border border-border/50 bg-secondary/70 px-3 py-1.5">
              <span className="text-xs font-semibold">Background Animation</span>
              <Switch
                aria-label="Toggle Background Animation"
                checked={working.appearance.backgroundEffects}
                onCheckedChange={(v) => updateAppearance('backgroundEffects', v)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Two-Column Studio Grid: Controls (Left) + Sticky Interactive Preview (Right) */}
      <div className="grid xl:grid-cols-[1.2fr_0.95fr] gap-5 items-start">
        {/* LEFT COLUMN: Controls */}
        <div className="space-y-4 min-w-0">
          {/* Quick Expand / Collapse Controls */}
          <div className="flex items-center justify-between gap-2 px-1">
            <span className="text-xs font-medium text-muted-foreground">
              Customize Sections (A–C)
            </span>
            <button
              type="button"
              onClick={() => {
                const allOpen = openSections.presets && openSections.colors && openSections.controls
                setOpenSections({
                  presets: !allOpen,
                  colors: !allOpen,
                  controls: !allOpen,
                })
              }}
              className="text-xs font-semibold text-primary hover:underline"
            >
              {openSections.presets && openSections.colors && openSections.controls
                ? 'Collapse All'
                : 'Expand All'}
            </button>
          </div>

          {/* A. Theme Presets Dropdown */}
          <CollapsibleThemeSection
            id="appearance-sec-presets"
            title="A. Built-In Theme Presets"
            icon={<Palette className="h-4 w-4 text-primary flex-shrink-0" />}
            open={openSections.presets}
            onToggle={() => toggleSection('presets')}
            summary={
              <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-primary/10 text-primary border border-primary/25 truncate max-w-[140px]">
                {working.name}
              </span>
            }
          >
            <CardContent className="space-y-3.5 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl border border-border/60 p-0.5 bg-background/50">
                  <button
                    type="button"
                    onClick={() => setPresetFilter('all')}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-xs font-medium transition-colors',
                      presetFilter === 'all'
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    All ({THEME_PRESETS.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPresetFilter('ios')}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-xs font-medium transition-colors',
                      presetFilter === 'ios'
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    iOS ({IOS_PRESET_IDS.size})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPresetFilter('favorites')}
                    className={cn(
                      'px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors',
                      presetFilter === 'favorites'
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Star className="h-3 w-3" />
                    Favorites ({favorites.length})
                  </button>
                </div>
                <span className="text-[11px] text-muted-foreground">
                  Preview instantly or apply directly to live site
                </span>
              </div>

              {visiblePresets.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border/60 bg-background/30 py-8 px-4 text-center text-xs text-muted-foreground">
                  No favourite themes yet. Click the star icon on any theme card to save it here.
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 gap-3">
                  {visiblePresets.map((preset) => {
                    const isSelected = working.presetId === preset.id
                    const isPublished = publishedTheme.presetId === preset.id
                    const isFav = favorites.includes(preset.id)
                    const swatches = [
                      preset.config.colors.mainBg,
                      preset.config.colors.sectionBg,
                      preset.config.colors.cardBg,
                      preset.config.colors.primary,
                      preset.config.colors.secondary,
                      preset.config.colors.highlight,
                    ]
                    return (
                      <div
                        key={preset.id}
                        className={cn(
                          'rounded-2xl border p-3.5 transition-all duration-200 flex flex-col justify-between gap-3 hover:-translate-y-0.5',
                          isSelected
                            ? 'border-primary bg-primary/5 ring-2 ring-primary/25 shadow-sm'
                            : 'border-border/60 bg-background/40 hover:border-primary/40'
                        )}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2 mb-1.5">
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-sm font-bold text-foreground">{preset.name}</span>
                                {preset.id === 'midnight-aurora' && (
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-muted text-muted-foreground border border-border/50">
                                    Default
                                  </span>
                                )}
                                {isPublished && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-500 border border-emerald-500/25">
                                    Live
                                  </span>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => toggleFavorite(preset.id)}
                              aria-label={isFav ? `Remove ${preset.name} from favorites` : `Add ${preset.name} to favorites`}
                              aria-pressed={isFav}
                              className={cn(
                                'h-7 w-7 rounded-full flex items-center justify-center border transition-colors flex-shrink-0',
                                isFav
                                  ? 'border-amber-400/50 bg-amber-400/15 text-amber-400'
                                  : 'border-border/50 bg-background/60 text-muted-foreground hover:text-amber-400'
                              )}
                            >
                              <Star className={cn('h-3.5 w-3.5', isFav && 'fill-current')} />
                            </button>
                          </div>

                          <p className="text-xs text-muted-foreground leading-relaxed mb-3">
                            {preset.description}
                          </p>

                          {/* Color Swatch Bar */}
                          <div className="flex items-center gap-1.5 mb-2">
                            {swatches.map((hex, i) => (
                              <span
                                key={`${preset.id}-sw-${i}`}
                                className="h-5 flex-1 rounded-lg border border-white/15 shadow-inner"
                                style={{ backgroundColor: hex }}
                                title={hex}
                              />
                            ))}
                          </div>
                          <p className="text-[11px] font-medium text-primary/90 flex items-center gap-1.5">
                            <Sparkles className="h-3 w-3 flex-shrink-0" />
                            <span className="truncate">{THEME_ANIMATION_META[preset.id].name}</span>
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant={isSelected ? 'secondary' : 'outline'}
                            className="flex-1 h-8 text-xs"
                            onClick={() => selectPreset(preset.id)}
                          >
                            {isSelected ? (
                              <>
                                <Check className="h-3.5 w-3.5 mr-1" /> Previewing
                              </>
                            ) : (
                              'Preview'
                            )}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={isPublished ? 'outline' : 'default'}
                            className="flex-1 h-8 text-xs"
                            disabled={busyAction !== null}
                            onClick={async () => {
                              const nextCfg = cloneThemeConfig(preset.config)
                              nextCfg.appearance.backgroundEffects = working.appearance.backgroundEffects
                              setWorking(nextCfg)
                              setHexInputs({ ...nextCfg.colors })
                              setBusyAction('publish')
                              const res = await publishTheme(nextCfg)
                              setBusyAction(null)
                              if (res.ok) {
                                notify(`Applied "${preset.name}" live across website`)
                              } else {
                                notify(res.error || 'Failed to apply theme')
                              }
                            }}
                          >
                            {isPublished ? 'Active Live' : 'Apply Theme'}
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </CollapsibleThemeSection>

          {/* B. Advanced Colour Customization Dropdown */}
          <CollapsibleThemeSection
            id="appearance-sec-colors"
            title="B. Advanced Colour Customization"
            open={openSections.colors}
            onToggle={() => toggleSection('colors')}
            summary={
              <div className="flex items-center gap-1.5">
                <div className="hidden sm:flex items-center gap-1">
                  {[working.colors.mainBg, working.colors.primary, working.colors.secondary, working.colors.highlight].map((hex, idx) => (
                    <span
                      key={idx}
                      className="h-3.5 w-3.5 rounded-full border border-white/20"
                      style={{ backgroundColor: hex }}
                      title={hex}
                    />
                  ))}
                </div>
                <span
                  className={cn(
                    'px-2 py-0.5 rounded-full border text-[10px] font-semibold',
                    lowContrastWarning
                      ? 'bg-amber-500/10 text-amber-500 border-amber-500/30'
                      : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25'
                  )}
                  title="Contrast ratio between Primary Text and Main/Card backgrounds"
                >
                  {contrastPrimaryMain.toFixed(1)}:1 {lowContrastWarning ? '(Low AA)' : '(AA)'}
                </span>
              </div>
            }
          >
            <CardContent className="space-y-3 pt-1">
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {COLOR_FIELDS.map((field) => {
                  const err = hexErrors[field.key]
                  const defaultHex = getPresetDefaultColor(working.presetId, field.key)
                  const isChangedFromPreset = working.colors[field.key] !== defaultHex
                  return (
                    <div
                      key={field.key}
                      className={cn(
                        'rounded-xl border p-3 bg-background/40 space-y-2',
                        err ? 'border-red-500/60' : 'border-border/50'
                      )}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-foreground truncate">{field.label}</span>
                        <button
                          type="button"
                          onClick={() => resetSingleColor(field.key)}
                          className={cn(
                            'text-[10px] font-medium px-1.5 py-0.5 rounded hover:bg-muted transition-colors',
                            isChangedFromPreset ? 'text-primary' : 'text-muted-foreground/60'
                          )}
                          title={`Reset ${field.label} to ${defaultHex}`}
                        >
                          Reset
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          aria-label={`${field.label} color picker`}
                          value={working.colors[field.key]}
                          onChange={(e) => updateColorPicker(field.key, e.target.value)}
                          className="h-9 w-10 rounded-lg border border-border/60 bg-transparent cursor-pointer p-0.5 flex-shrink-0"
                        />
                        <input
                          type="text"
                          aria-label={`${field.label} hex input`}
                          value={hexInputs[field.key]}
                          onChange={(e) => updateHexText(field.key, e.target.value)}
                          maxLength={7}
                          spellCheck={false}
                          className="w-full min-w-0 px-2.5 py-1.5 rounded-lg border border-border/60 bg-background text-foreground font-mono text-xs uppercase outline-none focus:ring-2 focus:ring-primary/30"
                        />
                      </div>

                      {err ? (
                        <p className="text-[11px] text-red-500 font-medium">{err}</p>
                      ) : (
                        <p className="text-[10px] text-muted-foreground truncate" title={field.hint}>
                          {field.hint}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </CollapsibleThemeSection>

          {/* C. Typography & Surface Controls Dropdown */}
          <CollapsibleThemeSection
            id="appearance-sec-controls"
            title="C. Typography & Surface Controls"
            open={openSections.controls}
            onToggle={() => toggleSection('controls')}
            summary={
              <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium bg-muted/70 text-muted-foreground border border-border/50 truncate max-w-[160px]">
                {working.appearance.headingFont} · {working.appearance.buttonRadius}
              </span>
            }
            headerAction={
              <button
                type="button"
                onClick={() =>
                  setWorking((prev) => ({
                    ...prev,
                    appearance: { ...DEFAULT_APPEARANCE },
                  }))
                }
                className="text-xs font-medium text-muted-foreground hover:text-primary transition-colors flex-shrink-0"
              >
                Reset
              </button>
            }
          >
            <CardContent className="space-y-4 pt-1">
              {/* Fonts */}
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="theme-heading-font" className={labelCls}>Heading Font</label>
                  <select
                    id="theme-heading-font"
                    value={working.appearance.headingFont}
                    onChange={(e) => updateAppearance('headingFont', e.target.value as ThemeFontFamily)}
                    className="w-full px-3 py-2 rounded-xl border border-border/60 bg-background text-foreground text-sm outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    {ALLOWED_FONTS.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="theme-body-font" className={labelCls}>Body Font</label>
                  <select
                    id="theme-body-font"
                    value={working.appearance.bodyFont}
                    onChange={(e) => updateAppearance('bodyFont', e.target.value as ThemeFontFamily)}
                    className="w-full px-3 py-2 rounded-xl border border-border/60 bg-background text-foreground text-sm outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    {ALLOWED_FONTS.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Chip Selectors */}
              <div className="grid sm:grid-cols-2 gap-4">
                <OptionChips
                  label="Button Radius"
                  options={ALLOWED_BUTTON_RADII}
                  value={working.appearance.buttonRadius}
                  onChange={(v) => updateAppearance('buttonRadius', v as ButtonRadiusOption)}
                />
                <OptionChips
                  label="Card Radius"
                  options={ALLOWED_CARD_RADII}
                  value={working.appearance.cardRadius}
                  onChange={(v) => updateAppearance('cardRadius', v as CardRadiusOption)}
                />
                <OptionChips
                  label="Border Style"
                  options={ALLOWED_BORDER_STYLES}
                  value={working.appearance.borderStyle}
                  onChange={(v) => updateAppearance('borderStyle', v as BorderStyleOption)}
                />
                <OptionChips
                  label="Shadow Intensity"
                  options={ALLOWED_SHADOWS}
                  value={working.appearance.shadowIntensity}
                  onChange={(v) => updateAppearance('shadowIntensity', v as ShadowIntensityOption)}
                />
                <OptionChips
                  label="Gradient Intensity"
                  options={ALLOWED_GRADIENTS}
                  value={working.appearance.gradientIntensity}
                  onChange={(v) => updateAppearance('gradientIntensity', v as GradientIntensityOption)}
                />
                <OptionChips
                  label="Animation Intensity"
                  options={ALLOWED_ANIMATIONS}
                  value={working.appearance.animationIntensity}
                  onChange={(v) => updateAppearance('animationIntensity', v as AnimationIntensityOption)}
                />
              </div>

              {/* Effect Toggles */}
              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-border/50 bg-background/40 px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-foreground">Theme Background Animations</p>
                    <p className="text-[11px] text-muted-foreground">Motion waves, grids, beams &amp; starfield</p>
                  </div>
                  <Switch
                    checked={working.appearance.backgroundEffects}
                    onCheckedChange={(v) => updateAppearance('backgroundEffects', v)}
                  />
                </div>
                <div className="flex items-center justify-between gap-3 rounded-xl border border-border/50 bg-background/40 px-3.5 py-2.5">
                  <div>
                    <p className="text-xs font-semibold text-foreground">Cursor Ambient Lighting</p>
                    <p className="text-[11px] text-muted-foreground">Hover spotlight across cards</p>
                  </div>
                  <Switch
                    checked={working.appearance.cursorLighting}
                    onCheckedChange={(v) => updateAppearance('cursorLighting', v)}
                  />
                </div>
              </div>
            </CardContent>
          </CollapsibleThemeSection>

          {/* E. Save, Apply, Reset, Export/Import Controls */}
          <Card className={cardSurfaceCls}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">E. Theme Actions, Backup &amp; Restore</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2.5">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-9"
                  onClick={handleSaveDraft}
                  disabled={busyAction !== null || hasHexErrors}
                >
                  <Save className="h-3.5 w-3.5 mr-1.5" /> Save Draft
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="default"
                  className="h-9"
                  onClick={() => setConfirmModal('publish')}
                  disabled={busyAction !== null || hasHexErrors}
                >
                  <Send className="h-3.5 w-3.5 mr-1.5" /> Publish Theme
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-9"
                  onClick={handleDiscard}
                  disabled={!hasUnsavedChanges || busyAction !== null}
                >
                  <X className="h-3.5 w-3.5 mr-1.5" /> Discard Changes
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-9 text-amber-500 hover:border-amber-500/40"
                  onClick={() => setConfirmModal('reset')}
                  disabled={busyAction !== null}
                >
                  <RotateCcw className="h-3.5 w-3.5 mr-1.5" /> Reset to Default
                </Button>
                <Button type="button" size="sm" variant="outline" className="h-9" onClick={handleExport}>
                  <Download className="h-3.5 w-3.5 mr-1.5" /> Export Theme
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-9"
                  onClick={() => importInputRef.current?.click()}
                >
                  <Upload className="h-3.5 w-3.5 mr-1.5" /> Import Theme
                </Button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) handleImportFile(f)
                    e.target.value = ''
                  }}
                />
              </div>

              {importError && (
                <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-500 font-medium flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 flex-shrink-0" />
                  <span>{importError}</span>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* RIGHT COLUMN: D. Sticky Interactive Live Website Preview */}
        <div className="xl:sticky xl:top-20 space-y-3 min-w-0">
          <Card className={cardSurfaceCls}>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Laptop className="h-4 w-4 text-primary" />
                    D. Interactive Live Website Preview
                  </CardTitle>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {differsFromPublished
                      ? 'Previewing uncommitted/draft look (Public site unaffected until Published)'
                      : 'Preview matches current published public website'}
                  </p>
                </div>

                <div className="inline-flex rounded-lg border border-border/60 p-0.5 bg-background/60">
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('desktop')}
                    className={cn(
                      'px-2 py-1 rounded-md text-xs inline-flex items-center gap-1 transition-colors',
                      previewDevice === 'desktop' ? 'bg-primary text-white' : 'text-muted-foreground hover:text-foreground'
                    )}
                    aria-label="Desktop preview"
                  >
                    <Monitor className="h-3.5 w-3.5" /> Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDevice('mobile')}
                    className={cn(
                      'px-2 py-1 rounded-md text-xs inline-flex items-center gap-1 transition-colors',
                      previewDevice === 'mobile' ? 'bg-primary text-white' : 'text-muted-foreground hover:text-foreground'
                    )}
                    aria-label="Mobile preview"
                  >
                    <Smartphone className="h-3.5 w-3.5" /> Mobile
                  </button>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-3 sm:p-4 pt-0">
              <div className="flex justify-center">
                <LiveThemePreviewCanvas config={working} device={previewDevice} />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Confirmation Dialogs */}
      {confirmModal && (
        <div
          className="fixed inset-0 z-[120] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="theme-confirm-title"
          onClick={() => busyAction === null && setConfirmModal(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  'h-10 w-10 rounded-xl flex items-center justify-center flex-shrink-0',
                  confirmModal === 'publish' ? 'bg-primary/15 text-primary' : 'bg-amber-500/15 text-amber-500'
                )}
              >
                {confirmModal === 'publish' ? (
                  <Send className="h-5 w-5" />
                ) : (
                  <RotateCcw className="h-5 w-5" />
                )}
              </div>
              <div>
                <h3 id="theme-confirm-title" className="text-lg font-bold">
                  {confirmModal === 'publish' ? 'Publish Theme to Live Website?' : 'Reset to Midnight Aurora Default?'}
                </h3>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                  {confirmModal === 'publish'
                    ? `This updates your public portfolio immediately to "${working.name}" for all visitors and persists across refreshes.`
                    : 'This restores the initial Midnight Aurora colors, typography, and appearance settings on both draft and published views.'}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmModal(null)}
                disabled={busyAction !== null}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant={confirmModal === 'publish' ? 'default' : 'destructive'}
                size="sm"
                disabled={busyAction !== null}
                onClick={confirmModal === 'publish' ? handleConfirmPublish : handleConfirmReset}
              >
                {busyAction
                  ? 'Applying…'
                  : confirmModal === 'publish'
                    ? 'Confirm & Publish'
                    : 'Confirm Reset'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function CollapsibleThemeSection({
  id,
  title,
  icon,
  summary,
  headerAction,
  open,
  onToggle,
  children,
}: {
  id: string
  title: string
  icon?: React.ReactNode
  summary?: React.ReactNode
  headerAction?: React.ReactNode
  open: boolean
  onToggle: () => void
  children: React.ReactNode
}) {
  return (
    <Card className={cardSurfaceCls}>
      <div className="flex items-center justify-between gap-2 px-5 py-3.5">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={id}
          className="flex flex-1 items-center justify-between gap-3 text-left min-w-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg"
        >
          <span className="flex items-center gap-2 min-w-0">
            {icon}
            <span className="text-sm sm:text-base font-semibold tracking-tight text-foreground truncate group-hover:text-primary transition-colors">
              {title}
            </span>
          </span>
          <span className="flex items-center gap-2 flex-shrink-0">
            {summary}
            <ChevronDown
              className={cn(
                'h-4 w-4 text-muted-foreground transition-transform duration-200',
                open && 'rotate-180 text-primary'
              )}
            />
          </span>
        </button>
        {headerAction && <div className="pl-2 border-l border-border/50">{headerAction}</div>}
      </div>

      {open && (
        <div id={id} className="border-t border-border/40 pt-3">
          {children}
        </div>
      )}
    </Card>
  )
}

function OptionChips({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly string[]
  value: string
  onChange: (next: string) => void
}) {
  return (
    <div>
      <span className={labelCls}>{label}</span>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            onClick={() => onChange(opt)}
            className={cn(
              'px-2.5 py-1 rounded-lg text-xs font-medium capitalize border transition-colors',
              value === opt
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-background/60 text-muted-foreground border-border/60 hover:text-foreground hover:border-primary/40'
            )}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  )
}

function LiveThemePreviewCanvas({
  config,
  device,
}: {
  config: ThemeConfig
  device: 'desktop' | 'mobile'
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [spotPos, setSpotPos] = useState({ x: 50, y: 50, active: false })

  useEffect(() => {
    if (containerRef.current) {
      applyThemeVarsToElement(containerRef.current, config)
    }
  }, [config])

  const { appearance } = config
  const vars = getThemeCssVars(config)
  const mainHex = vars['--theme-main-hex']
  const sectionHex = vars['--theme-section-hex']
  const cardHex = vars['--theme-card-hex']
  const cardTextHex = vars['--theme-card-text-hex']
  const primaryHex = vars['--theme-primary-hex']
  const secondaryHex = vars['--theme-secondary-hex']
  const highlightHex = vars['--theme-highlight-hex']
  const textPrimaryHex = vars['--theme-text-hex']
  const textSecondaryHex = vars['--theme-muted-hex']
  const borderHex = vars['--theme-border-hex']

  const gradOpacity =
    appearance.gradientIntensity === 'off'
      ? 0
      : appearance.gradientIntensity === 'subtle'
        ? 0.45
        : appearance.gradientIntensity === 'vivid'
          ? 0.95
          : 0.7

  const borderStroke =
    appearance.borderStyle === 'none'
      ? 'transparent'
      : appearance.borderStyle === 'glow'
        ? `${primaryHex}66`
        : appearance.borderStyle === 'crisp'
          ? borderHex
          : `${borderHex}88`

  return (
    <div
      ref={containerRef}
      onMouseMove={(e) => {
        if (!appearance.cursorLighting) return
        const r = e.currentTarget.getBoundingClientRect()
        setSpotPos({
          x: ((e.clientX - r.left) / r.width) * 100,
          y: ((e.clientY - r.top) / r.height) * 100,
          active: true,
        })
      }}
      onMouseLeave={() => setSpotPos((p) => ({ ...p, active: false }))}
      className={cn(
        'relative overflow-hidden border transition-all duration-300',
        device === 'mobile' ? 'w-[320px] max-w-full rounded-[1.5rem]' : 'w-full rounded-xl'
      )}
      style={{
        backgroundColor: mainHex,
        color: textPrimaryHex,
        borderColor: borderStroke,
        fontFamily: 'var(--font-body)',
      }}
    >
      {/* Theme-Matched Animated Background Preview */}
      {appearance.backgroundEffects && (
        <ThemeAnimatedBackdrop
          presetId={config.presetId}
          colors={config.colors}
          gradientOpacity={gradOpacity}
          animate={appearance.animationIntensity !== 'none'}
          cursorLighting={appearance.cursorLighting}
          compact
          className="absolute inset-0"
        />
      )}

      {/* Cursor Lighting Spotlight Preview */}
      {appearance.cursorLighting && spotPos.active && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-200"
          style={{
            background: `radial-gradient(220px circle at ${spotPos.x}% ${spotPos.y}%, ${primaryHex}22, transparent 70%)`,
          }}
        />
      )}

      {/* Preview Navigation Bar */}
      <div
        className="relative z-10 px-4 py-2.5 flex items-center justify-between border-b backdrop-blur-md"
        style={{
          borderColor: borderStroke,
          backgroundColor: `${mainHex}CC`,
        }}
      >
        <div className="flex items-center gap-2">
          <div
            className="h-6 w-6 flex items-center justify-center text-[10px] font-bold text-white"
            style={{
              borderRadius: 'var(--btn-radius)',
              background: `linear-gradient(135deg, ${primaryHex}, ${secondaryHex})`,
            }}
          >
            YA
          </div>
          <span
            className="text-xs font-bold tracking-tight"
            style={{ fontFamily: 'var(--font-heading)', color: textPrimaryHex }}
          >
            YASH APAR
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-[10px]">
          {device === 'desktop' && (
            <>
              <span style={{ color: primaryHex }} className="font-semibold">Home</span>
              <span style={{ color: textSecondaryHex }}>Projects</span>
              <span style={{ color: textSecondaryHex }}>Skills</span>
            </>
          )}
          <span
            className="px-2.5 py-1 text-[10px] font-semibold text-white"
            style={{
              borderRadius: 'var(--btn-radius)',
              background: `linear-gradient(135deg, ${primaryHex}, ${secondaryHex})`,
            }}
          >
            Contact
          </span>
        </div>
      </div>

      {/* Preview Hero */}
      <div className="relative z-10 p-4 sm:p-5 space-y-3">
        <span
          className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border"
          style={{
            color: primaryHex,
            borderColor: `${primaryHex}44`,
            backgroundColor: `${primaryHex}18`,
          }}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Open to Software Roles
        </span>

        <div className="space-y-1">
          <h4
            className="text-xl font-bold tracking-tight"
            style={{ fontFamily: 'var(--font-heading)', color: textPrimaryHex }}
          >
            Yash Apar
          </h4>
          <p
            className="text-xs font-semibold"
            style={{
              backgroundImage: `linear-gradient(90deg, ${primaryHex}, ${highlightHex}, ${secondaryHex})`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Software Developer &amp; IT Engineer
          </p>
          <p className="text-[11px] leading-relaxed" style={{ color: textSecondaryHex }}>
            Building React &amp; TypeScript applications, Python REST APIs, and scalable data workflows.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 pt-0.5">
          <span
            className="px-3 py-1.5 text-[11px] font-semibold text-white"
            style={{
              borderRadius: 'var(--btn-radius)',
              background: `linear-gradient(90deg, ${primaryHex}, ${secondaryHex})`,
            }}
          >
            Explore Projects
          </span>
          <span
            className="px-3 py-1.5 text-[11px] font-semibold border"
            style={{
              borderRadius: 'var(--btn-radius)',
              borderColor: borderStroke,
              color: textPrimaryHex,
              backgroundColor: cardHex,
            }}
          >
            Download Resume
          </span>
        </div>
      </div>

      {/* Preview Section Background + Bento Card */}
      <div
        className="relative z-10 p-4 border-t space-y-3"
        style={{
          backgroundColor:
            config.presetId === 'ios26-glass-light' || config.presetId === 'ios26-glass-dark'
              ? `${sectionHex}B5`
              : sectionHex,
          borderColor: borderStroke,
        }}
      >
        <div className="flex items-center justify-between">
          <span
            className="text-xs font-bold"
            style={{ fontFamily: 'var(--font-heading)', color: textPrimaryHex }}
          >
            Featured Section Card
          </span>
          <span
            className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
            style={{
              color: highlightHex,
              backgroundColor: `${highlightHex}1E`,
            }}
          >
            Highlight Badge
          </span>
        </div>

        <div
          className="p-3.5 border transition-all backdrop-blur-xl"
          style={{
            backgroundColor:
              config.presetId === 'ios26-glass-light'
                ? 'rgba(255, 255, 255, 0.68)'
                : config.presetId === 'ios26-glass-dark'
                  ? 'rgba(18, 27, 48, 0.58)'
                  : cardHex,
            color: cardTextHex,
            borderColor: borderStroke,
            borderRadius: 'var(--card-radius)',
            boxShadow:
              config.presetId === 'ios26-glass-light'
                ? 'inset 0 1px 0 rgba(255,255,255,0.9), 0 10px 24px rgba(15,23,42,0.08)'
                : config.presetId === 'ios26-glass-dark'
                  ? 'inset 0 1px 0 rgba(255,255,255,0.24), 0 12px 26px rgba(0,0,0,0.35)'
                  : 'var(--card-shadow)',
          }}
        >
          <p
            className="text-xs font-bold mb-1"
            style={{ fontFamily: 'var(--font-heading)', color: cardTextHex }}
          >
            ACET Attendance System
          </p>
          <p className="text-[11px] leading-relaxed mb-2.5 opacity-80" style={{ color: cardTextHex }}>
            Full-stack Django portal with enrollment, daily roll tracking, and analytics reporting.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {['Python', 'Django', 'SQLite'].map((tag) => (
              <span
                key={tag}
                className="px-2 py-0.5 text-[10px] font-medium border"
                style={{
                  borderRadius: 'calc(var(--btn-radius) * 0.65)',
                  borderColor: borderStroke,
                  color: secondaryHex,
                  backgroundColor: `${secondaryHex}14`,
                }}
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
