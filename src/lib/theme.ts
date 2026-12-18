import {
  ALLOWED_ANIMATIONS,
  ALLOWED_BORDER_STYLES,
  ALLOWED_BUTTON_RADII,
  ALLOWED_CARD_RADII,
  ALLOWED_FONTS,
  ALLOWED_GRADIENTS,
  ALLOWED_SHADOWS,
  cloneThemeConfig,
  contrastRatio,
  DEFAULT_APPEARANCE,
  DEFAULT_THEME,
  hexToHslComponents,
  isLightHex,
  isValidHexColor,
  mixHexColors,
  normalizeHex,
  sanitizeThemeConfig,
  THEME_PRESETS,
  validateThemeStrict,
  type AnimationIntensityOption,
  type BorderStyleOption,
  type ButtonRadiusOption,
  type CardRadiusOption,
  type GradientIntensityOption,
  type PersistedThemeRecord,
  type ShadowIntensityOption,
  type ThemeAppearance,
  type ThemeColors,
  type ThemeConfig,
  type ThemeFontFamily,
  type ThemePresetDefinition,
  type ThemePresetId,
} from '../../api/_lib/themeSchema'

export {
  ALLOWED_ANIMATIONS,
  ALLOWED_BORDER_STYLES,
  ALLOWED_BUTTON_RADII,
  ALLOWED_CARD_RADII,
  ALLOWED_FONTS,
  ALLOWED_GRADIENTS,
  ALLOWED_SHADOWS,
  cloneThemeConfig,
  contrastRatio,
  DEFAULT_APPEARANCE,
  DEFAULT_THEME,
  hexToHslComponents,
  isLightHex,
  isValidHexColor,
  mixHexColors,
  normalizeHex,
  sanitizeThemeConfig,
  THEME_PRESETS,
  validateThemeStrict,
}

export type {
  AnimationIntensityOption,
  BorderStyleOption,
  ButtonRadiusOption,
  CardRadiusOption,
  GradientIntensityOption,
  PersistedThemeRecord,
  ShadowIntensityOption,
  ThemeAppearance,
  ThemeColors,
  ThemeConfig,
  ThemeFontFamily,
  ThemePresetDefinition,
  ThemePresetId,
}

export const THEME_STORAGE_KEY = 'portfolio-theme-config-v1'
const FONT_LINK_ID = 'dynamic-theme-fonts'

const GOOGLE_FONT_PARAMS: Record<ThemeFontFamily, string> = {
  Inter: '',
  'Plus Jakarta Sans': 'Plus+Jakarta+Sans:wght@400;500;600;700;800',
  'Space Grotesk': 'Space+Grotesk:wght@400;500;600;700',
  Outfit: 'Outfit:wght@400;500;600;700;800',
  Sora: 'Sora:wght@400;500;600;700;800',
  'DM Sans': 'DM+Sans:wght@400;500;600;700',
  'JetBrains Mono': 'JetBrains+Mono:wght@400;500;600;700',
}

const BUTTON_RADIUS_MAP: Record<ButtonRadiusOption, string> = {
  sharp: '0.25rem',
  rounded: '0.75rem',
  soft: '1rem',
  pill: '9999px',
}

const CARD_RADIUS_MAP: Record<CardRadiusOption, string> = {
  subtle: '0.5rem',
  balanced: '1rem',
  large: '1.5rem',
}

const SHADOW_MAP: Record<ShadowIntensityOption, string> = {
  none: 'none',
  soft: '0 4px 16px -4px rgba(0, 0, 0, 0.22)',
  medium: '0 12px 30px -8px rgba(0, 0, 0, 0.35)',
  elevated: '0 22px 48px -10px rgba(0, 0, 0, 0.5)',
}

const GRADIENT_OPACITY_MAP: Record<GradientIntensityOption, string> = {
  off: '0',
  subtle: '0.55',
  balanced: '1',
  vivid: '1.35',
}

const ANIM_SCALE_MAP: Record<AnimationIntensityOption, string> = {
  none: '0',
  subtle: '0.6',
  normal: '1',
  expressive: '1.3',
}

export function loadCachedThemeRecord(): PersistedThemeRecord | null {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Record<string, unknown>
    // Handle both { published, draft, updatedAt } or legacy flat ThemeConfig
    if (parsed && typeof parsed === 'object' && parsed.published) {
      const published = sanitizeThemeConfig(parsed.published, DEFAULT_THEME)
      const draft = parsed.draft ? sanitizeThemeConfig(parsed.draft, published) : null
      const updatedAt = typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString()
      return { published, draft, updatedAt }
    }
    if (parsed && typeof parsed === 'object' && parsed.colors) {
      const migrated = sanitizeThemeConfig(parsed, DEFAULT_THEME)
      return {
        published: migrated,
        draft: null,
        updatedAt: new Date().toISOString(),
      }
    }
    return null
  } catch {
    return null
  }
}

export function saveCachedThemeRecord(record: PersistedThemeRecord): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(record))
  } catch {
    // ignore storage quota failures
  }
}

export function loadThemeFonts(headingFont: ThemeFontFamily, bodyFont: ThemeFontFamily): void {
  if (typeof document === 'undefined') return
  const families = Array.from(new Set([headingFont, bodyFont]))
    .map((f) => GOOGLE_FONT_PARAMS[f])
    .filter(Boolean)

  let link = document.getElementById(FONT_LINK_ID) as HTMLLinkElement | null
  if (families.length === 0) {
    if (link) link.remove()
    return
  }
  const href = `https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join('&')}&display=swap`
  if (!link) {
    link = document.createElement('link')
    link.id = FONT_LINK_ID
    link.rel = 'stylesheet'
    document.head.appendChild(link)
  }
  if (link.href !== href) {
    link.href = href
  }
}

function deriveMutedSurface(cardBg: string, isCardLight: boolean): string {
  return mixHexColors(cardBg, isCardLight ? '#E2E8F0' : '#FFFFFF', isCardLight ? 0.52 : 0.08)
}

export function getThemeCssVars(config: ThemeConfig, polarityOverride?: 'dark' | 'light'): Record<string, string> {
  const safe = sanitizeThemeConfig(config, DEFAULT_THEME)
  const { colors, appearance } = safe
  const nativeLight = isLightHex(colors.mainBg)

  let mainBg = colors.mainBg
  let sectionBg = colors.sectionBg
  const cardBg = colors.cardBg
  const cardTextPrimary = colors.textPrimary
  let canvasTextPrimary = colors.textPrimary
  let canvasTextSecondary = colors.textSecondary
  const border = colors.border
  const primaryHex = colors.primary
  const secondaryHex = colors.secondary

  // Allow light/dark polarity override cleanly if visitor flips Sun/Moon toggle in Navbar
  let effectiveCardBg = cardBg
  let effectiveCardText = cardTextPrimary
  let effectiveCardMuted = colors.textSecondary
  let effectiveBorder = border
  const currentLight = isLightHex(mainBg)
  if (polarityOverride && polarityOverride === 'light' && !currentLight) {
    mainBg = '#F8FAFC'
    sectionBg = '#F1F5F9'
    effectiveCardBg = '#FFFFFF'
    canvasTextPrimary = '#0F172A'
    effectiveCardText = '#0F172A'
    canvasTextSecondary = '#475569'
    effectiveCardMuted = '#475569'
    effectiveBorder = '#CBD5E1'
  } else if (polarityOverride && polarityOverride === 'dark' && (currentLight || nativeLight)) {
    mainBg = '#080D1A'
    sectionBg = '#0D1424'
    effectiveCardBg = '#111C30'
    canvasTextPrimary = '#F8FAFC'
    effectiveCardText = '#F8FAFC'
    canvasTextSecondary = '#94A3B8'
    effectiveCardMuted = '#94A3B8'
    effectiveBorder = '#263449'
  }

  const isCardLight = isLightHex(effectiveCardBg)
  const secondarySurface = deriveMutedSurface(effectiveCardBg, isCardLight)
  const primaryFg = isLightHex(primaryHex) ? '#0F172A' : '#FFFFFF'
  const accentFg = isLightHex(secondaryHex) ? '#0F172A' : '#FFFFFF'
  const highlightFg = isLightHex(colors.highlight) ? '#0F172A' : '#FFFFFF'

  const borderAlpha =
    appearance.borderStyle === 'none'
      ? '0'
      : appearance.borderStyle === 'crisp'
        ? '0.95'
        : appearance.borderStyle === 'glow'
          ? '0.75'
          : '0.55'

  const borderColorHsl =
    appearance.borderStyle === 'glow'
      ? hexToHslComponents(mixHexColors(effectiveBorder, primaryHex, 0.42))
      : hexToHslComponents(effectiveBorder)

  const headingStack = `'${appearance.headingFont}', system-ui, -apple-system, sans-serif`
  const bodyStack = `'${appearance.bodyFont}', system-ui, -apple-system, sans-serif`

  return {
    '--background': hexToHslComponents(mainBg),
    '--section-bg': hexToHslComponents(sectionBg),
    '--foreground': hexToHslComponents(canvasTextPrimary),
    '--canvas-foreground': hexToHslComponents(canvasTextPrimary),
    '--canvas-muted-foreground': hexToHslComponents(canvasTextSecondary),
    '--card': hexToHslComponents(effectiveCardBg),
    '--card-foreground': hexToHslComponents(effectiveCardText),
    '--card-muted-foreground': hexToHslComponents(effectiveCardMuted),
    '--popover': hexToHslComponents(effectiveCardBg),
    '--popover-foreground': hexToHslComponents(effectiveCardText),
    '--primary': hexToHslComponents(primaryHex),
    '--primary-foreground': hexToHslComponents(primaryFg),
    '--secondary': hexToHslComponents(secondarySurface),
    '--secondary-foreground': hexToHslComponents(effectiveCardText),
    '--muted': hexToHslComponents(secondarySurface),
    '--muted-foreground': hexToHslComponents(canvasTextSecondary),
    '--accent': hexToHslComponents(secondaryHex),
    '--accent-foreground': hexToHslComponents(accentFg),
    '--highlight': hexToHslComponents(colors.highlight),
    '--highlight-foreground': hexToHslComponents(highlightFg),
    '--border': borderColorHsl,
    '--input': borderColorHsl,
    '--ring': hexToHslComponents(primaryHex),
    '--theme-main-hex': mainBg,
    '--theme-section-hex': sectionBg,
    '--theme-card-hex': effectiveCardBg,
    '--theme-card-text-hex': effectiveCardText,
    '--theme-primary-hex': primaryHex,
    '--theme-secondary-hex': secondaryHex,
    '--theme-highlight-hex': colors.highlight,
    '--theme-text-hex': canvasTextPrimary,
    '--theme-muted-hex': canvasTextSecondary,
    '--theme-border-hex': effectiveBorder,
    '--font-heading': headingStack,
    '--font-body': bodyStack,
    '--btn-radius': BUTTON_RADIUS_MAP[appearance.buttonRadius],
    '--card-radius': CARD_RADIUS_MAP[appearance.cardRadius],
    '--radius': CARD_RADIUS_MAP[appearance.cardRadius],
    '--border-alpha': borderAlpha,
    '--card-shadow': SHADOW_MAP[appearance.shadowIntensity],
    '--gradient-strength': GRADIENT_OPACITY_MAP[appearance.gradientIntensity],
    '--aurora-enabled': appearance.backgroundEffects ? '1' : '0',
    '--cursor-lighting': appearance.cursorLighting ? '1' : '0',
    '--anim-scale': ANIM_SCALE_MAP[appearance.animationIntensity],
  }
}

export function applyThemeToDocument(config: ThemeConfig, polarityOverride?: 'dark' | 'light'): void {
  if (typeof document === 'undefined') return
  const vars = getThemeCssVars(config, polarityOverride)
  const root = document.documentElement
  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v)
  }

  const effectiveIsLight = polarityOverride
    ? polarityOverride === 'light'
    : isLightHex(config.colors.mainBg)
  root.classList.remove('light', 'dark')
  root.classList.add(effectiveIsLight ? 'light' : 'dark')
  if (config.presetId === 'ios26-glass-light') {
    root.dataset.iosGlass = 'light'
  } else if (config.presetId === 'ios26-glass-dark') {
    root.dataset.iosGlass = 'dark'
  } else {
    delete root.dataset.iosGlass
  }

  const metaTheme = document.querySelector('meta[name="theme-color"]')
  if (metaTheme) {
    metaTheme.setAttribute('content', vars['--theme-main-hex'])
  }

  loadThemeFonts(config.appearance.headingFont, config.appearance.bodyFont)
}

export function applyThemeVarsToElement(el: HTMLElement, config: ThemeConfig): void {
  const vars = getThemeCssVars(config)
  for (const [k, v] of Object.entries(vars)) {
    el.style.setProperty(k, v)
  }
  loadThemeFonts(config.appearance.headingFont, config.appearance.bodyFont)
}

export function createCustomPresetFromConfig(base: ThemeConfig, patchColors?: Partial<ThemeColors>): ThemeConfig {
  const mergedColors = patchColors ? { ...base.colors, ...patchColors } : { ...base.colors }
  const matchedPreset = THEME_PRESETS.find(
    (p) =>
      p.config.colors.mainBg === mergedColors.mainBg &&
      p.config.colors.sectionBg === mergedColors.sectionBg &&
      p.config.colors.cardBg === mergedColors.cardBg &&
      p.config.colors.primary === mergedColors.primary &&
      p.config.colors.secondary === mergedColors.secondary &&
      p.config.colors.highlight === mergedColors.highlight &&
      p.config.colors.textPrimary === mergedColors.textPrimary &&
      p.config.colors.textSecondary === mergedColors.textSecondary &&
      p.config.colors.border === mergedColors.border
  )
  return {
    presetId: matchedPreset ? matchedPreset.id : 'custom',
    name: matchedPreset ? matchedPreset.name : 'Custom Theme',
    colors: mergedColors,
    appearance: { ...base.appearance },
  }
}
