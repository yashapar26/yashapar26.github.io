export type ThemePresetId =
  | 'midnight-aurora'
  | 'apple-pure'
  | 'obsidian-luxury'
  | 'cyber-blue'
  | 'cosmic-purple'
  | 'champagne-minimal'
  | 'emerald-elite'
  | 'titanium-pro'
  | 'soft-pastel'
  | 'monochrome-studio'
  | 'oceanic-glass'
  | 'sunset-creative'
  | 'ios26-glass-light'
  | 'ios26-glass-dark'
  | 'ios18-iridescence'
  | 'apple-intelligence'
  | 'ios-astronomy'
  | 'ios-weather'
  | 'iphone-titanium'
  | 'ios-standby-night'
  | 'custom'

export type ThemeFontFamily =
  | 'Inter'
  | 'Plus Jakarta Sans'
  | 'Space Grotesk'
  | 'Outfit'
  | 'Sora'
  | 'DM Sans'
  | 'JetBrains Mono'

export type ButtonRadiusOption = 'sharp' | 'rounded' | 'soft' | 'pill'
export type CardRadiusOption = 'subtle' | 'balanced' | 'large'
export type BorderStyleOption = 'subtle' | 'crisp' | 'glow' | 'none'
export type ShadowIntensityOption = 'none' | 'soft' | 'medium' | 'elevated'
export type GradientIntensityOption = 'off' | 'subtle' | 'balanced' | 'vivid'
export type AnimationIntensityOption = 'none' | 'subtle' | 'normal' | 'expressive'

export interface ThemeColors {
  mainBg: string
  sectionBg: string
  cardBg: string
  primary: string
  secondary: string
  highlight: string
  textPrimary: string
  textSecondary: string
  border: string
}

export interface ThemeAppearance {
  headingFont: ThemeFontFamily
  bodyFont: ThemeFontFamily
  buttonRadius: ButtonRadiusOption
  cardRadius: CardRadiusOption
  borderStyle: BorderStyleOption
  shadowIntensity: ShadowIntensityOption
  gradientIntensity: GradientIntensityOption
  backgroundEffects: boolean
  cursorLighting: boolean
  animationIntensity: AnimationIntensityOption
}

export interface ThemeConfig {
  presetId: ThemePresetId
  name: string
  colors: ThemeColors
  appearance: ThemeAppearance
}

export interface ThemePresetDefinition {
  id: Exclude<ThemePresetId, 'custom'>
  name: string
  description: string
  config: ThemeConfig
}

export interface PersistedThemeRecord {
  published: ThemeConfig
  draft: ThemeConfig | null
  updatedAt: string
}

export const ALLOWED_FONTS: readonly ThemeFontFamily[] = [
  'Inter',
  'Plus Jakarta Sans',
  'Space Grotesk',
  'Outfit',
  'Sora',
  'DM Sans',
  'JetBrains Mono',
]

export const ALLOWED_BUTTON_RADII: readonly ButtonRadiusOption[] = ['sharp', 'rounded', 'soft', 'pill']
export const ALLOWED_CARD_RADII: readonly CardRadiusOption[] = ['subtle', 'balanced', 'large']
export const ALLOWED_BORDER_STYLES: readonly BorderStyleOption[] = ['subtle', 'crisp', 'glow', 'none']
export const ALLOWED_SHADOWS: readonly ShadowIntensityOption[] = ['none', 'soft', 'medium', 'elevated']
export const ALLOWED_GRADIENTS: readonly GradientIntensityOption[] = ['off', 'subtle', 'balanced', 'vivid']
export const ALLOWED_ANIMATIONS: readonly AnimationIntensityOption[] = ['none', 'subtle', 'normal', 'expressive']

export const DEFAULT_APPEARANCE: ThemeAppearance = {
  headingFont: 'Inter',
  bodyFont: 'Inter',
  buttonRadius: 'rounded',
  cardRadius: 'balanced',
  borderStyle: 'subtle',
  shadowIntensity: 'medium',
  gradientIntensity: 'balanced',
  backgroundEffects: true,
  cursorLighting: true,
  animationIntensity: 'normal',
}

export const THEME_PRESETS: readonly ThemePresetDefinition[] = [
  {
    id: 'midnight-aurora',
    name: 'Midnight Aurora',
    description: 'Deep navy-slate canvas illuminated by sapphire blue, cyan glow, and violet accents.',
    config: {
      presetId: 'midnight-aurora',
      name: 'Midnight Aurora',
      colors: {
        mainBg: '#080D1A',
        sectionBg: '#0D1424',
        cardBg: '#111C30',
        primary: '#3B82F6',
        secondary: '#22D3EE',
        highlight: '#8B5CF6',
        textPrimary: '#F8FAFC',
        textSecondary: '#94A3B8',
        border: '#263449',
      },
      appearance: { ...DEFAULT_APPEARANCE },
    },
  },
  {
    id: 'apple-pure',
    name: 'Apple Pure',
    description: 'Clean studio white, soft aluminum surfaces, crisp hairline borders, and Cupertino blue.',
    config: {
      presetId: 'apple-pure',
      name: 'Apple Pure',
      colors: {
        mainBg: '#FFFFFF',
        sectionBg: '#F5F5F7',
        cardBg: '#FFFFFF',
        primary: '#0071E3',
        secondary: '#5AC8FA',
        highlight: '#5856D6',
        textPrimary: '#1D1D1F',
        textSecondary: '#6E6E73',
        border: '#D2D2D7',
      },
      appearance: { ...DEFAULT_APPEARANCE, shadowIntensity: 'soft', gradientIntensity: 'subtle' },
    },
  },
  {
    id: 'obsidian-luxury',
    name: 'Obsidian Luxury',
    description: 'Deep obsidian black paired with warm champagne amber, gold highlights, and editorial rose.',
    config: {
      presetId: 'obsidian-luxury',
      name: 'Obsidian Luxury',
      colors: {
        mainBg: '#09090B',
        sectionBg: '#111114',
        cardBg: '#18181D',
        primary: '#F59E0B',
        secondary: '#FB7185',
        highlight: '#FBBF24',
        textPrimary: '#FAFAFA',
        textSecondary: '#A1A1AA',
        border: '#27272F',
      },
      appearance: { ...DEFAULT_APPEARANCE, borderStyle: 'crisp' },
    },
  },
  {
    id: 'cyber-blue',
    name: 'Cyber Blue',
    description: 'High-contrast cyber-slate backdrop with electric sky blue and neon teal edges.',
    config: {
      presetId: 'cyber-blue',
      name: 'Cyber Blue',
      colors: {
        mainBg: '#040B16',
        sectionBg: '#081426',
        cardBg: '#0D1E36',
        primary: '#0EA5E9',
        secondary: '#06B6D4',
        highlight: '#6366F1',
        textPrimary: '#F0F9FF',
        textSecondary: '#93C5FD',
        border: '#1E3A5F',
      },
      appearance: { ...DEFAULT_APPEARANCE, borderStyle: 'glow', gradientIntensity: 'vivid' },
    },
  },
  {
    id: 'cosmic-purple',
    name: 'Cosmic Purple',
    description: 'Velvet nebula purple depths accented by vivid orchid, magenta, and starlight cyan.',
    config: {
      presetId: 'cosmic-purple',
      name: 'Cosmic Purple',
      colors: {
        mainBg: '#0B0714',
        sectionBg: '#120D22',
        cardBg: '#1A1332',
        primary: '#A855F7',
        secondary: '#EC4899',
        highlight: '#38BDF8',
        textPrimary: '#FAF5FF',
        textSecondary: '#C4B5FD',
        border: '#2E2050',
      },
      appearance: { ...DEFAULT_APPEARANCE, gradientIntensity: 'vivid' },
    },
  },
  {
    id: 'champagne-minimal',
    name: 'Champagne Minimal',
    description: 'Warm ivory limestone surfaces balanced with deep espresso typography and burnished bronze.',
    config: {
      presetId: 'champagne-minimal',
      name: 'Champagne Minimal',
      colors: {
        mainBg: '#FAF8F5',
        sectionBg: '#F3EFE8',
        cardBg: '#FFFFFF',
        primary: '#B45309',
        secondary: '#D97706',
        highlight: '#9F1239',
        textPrimary: '#1C1917',
        textSecondary: '#57534E',
        border: '#E5DDD0',
      },
      appearance: { ...DEFAULT_APPEARANCE, shadowIntensity: 'soft', gradientIntensity: 'subtle' },
    },
  },
  {
    id: 'emerald-elite',
    name: 'Emerald Elite',
    description: 'Refined deep forest-slate canvas paired with precision emerald and luminous mint teal.',
    config: {
      presetId: 'emerald-elite',
      name: 'Emerald Elite',
      colors: {
        mainBg: '#04110D',
        sectionBg: '#071C15',
        cardBg: '#0C281F',
        primary: '#10B981',
        secondary: '#2DD4BF',
        highlight: '#34D399',
        textPrimary: '#ECFDF5',
        textSecondary: '#99C9BA',
        border: '#1A4235',
      },
      appearance: { ...DEFAULT_APPEARANCE, borderStyle: 'subtle' },
    },
  },
  {
    id: 'titanium-pro',
    name: 'Titanium Pro',
    description: 'Brushed dark titanium aluminum tones with cool steel blue and warm desert sand accents.',
    config: {
      presetId: 'titanium-pro',
      name: 'Titanium Pro',
      colors: {
        mainBg: '#121316',
        sectionBg: '#1A1B1F',
        cardBg: '#222429',
        primary: '#60A5FA',
        secondary: '#94A3B8',
        highlight: '#E2C799',
        textPrimary: '#F4F4F6',
        textSecondary: '#A1A5B0',
        border: '#343740',
      },
      appearance: { ...DEFAULT_APPEARANCE, borderStyle: 'crisp' },
    },
  },
  {
    id: 'soft-pastel',
    name: 'Soft Pastel',
    description: 'Airy lavender-mist white surfaces with gentle lilac, blossom pink, and sky highlights.',
    config: {
      presetId: 'soft-pastel',
      name: 'Soft Pastel',
      colors: {
        mainBg: '#FDFBFF',
        sectionBg: '#F5F0FA',
        cardBg: '#FFFFFF',
        primary: '#8B5CF6',
        secondary: '#F472B6',
        highlight: '#38BDF8',
        textPrimary: '#1E1B2E',
        textSecondary: '#5B5475',
        border: '#E4DCF0',
      },
      appearance: { ...DEFAULT_APPEARANCE, shadowIntensity: 'soft', cardRadius: 'large' },
    },
  },
  {
    id: 'monochrome-studio',
    name: 'Monochrome Studio',
    description: 'Pure neutral gallery black and crisp architectural grayscale with high-contrast precision.',
    config: {
      presetId: 'monochrome-studio',
      name: 'Monochrome Studio',
      colors: {
        mainBg: '#0A0A0A',
        sectionBg: '#121212',
        cardBg: '#1A1A1A',
        primary: '#E5E5E5',
        secondary: '#A3A3A3',
        highlight: '#FFFFFF',
        textPrimary: '#FAFAFA',
        textSecondary: '#A3A3A3',
        border: '#2E2E2E',
      },
      appearance: { ...DEFAULT_APPEARANCE, borderStyle: 'crisp', gradientIntensity: 'subtle' },
    },
  },
  {
    id: 'oceanic-glass',
    name: 'Oceanic Glass',
    description: 'Deep abyssal marine teal surfaces layered with crisp cyan glass and aquamarine light.',
    config: {
      presetId: 'oceanic-glass',
      name: 'Oceanic Glass',
      colors: {
        mainBg: '#05131A',
        sectionBg: '#091E29',
        cardBg: '#0E2B3A',
        primary: '#06B6D4',
        secondary: '#38BDF8',
        highlight: '#2DD4BF',
        textPrimary: '#ECFEFF',
        textSecondary: '#94C8D8',
        border: '#1B495E',
      },
      appearance: { ...DEFAULT_APPEARANCE, gradientIntensity: 'vivid' },
    },
  },
  {
    id: 'sunset-creative',
    name: 'Sunset Creative',
    description: 'Warm twilight plum backdrop energized by radiant rose-coral, tangerine, and golden glow.',
    config: {
      presetId: 'sunset-creative',
      name: 'Sunset Creative',
      colors: {
        mainBg: '#14090E',
        sectionBg: '#1E0E15',
        cardBg: '#29131D',
        primary: '#F43F5E',
        secondary: '#FB923C',
        highlight: '#FBBF24',
        textPrimary: '#FFF5F7',
        textSecondary: '#D8ABB8',
        border: '#442030',
      },
      appearance: { ...DEFAULT_APPEARANCE, gradientIntensity: 'vivid' },
    },
  },
  {
    id: 'ios26-glass-light',
    name: 'iOS 26 Liquid Glass (Light)',
    description: 'Cupertino frosted translucent panels with white specular rims above sky, iris, and pearl liquid blobs.',
    config: {
      presetId: 'ios26-glass-light',
      name: 'iOS 26 Liquid Glass (Light)',
      colors: {
        mainBg: '#F4F7FB',
        sectionBg: '#EBF0F8',
        cardBg: '#FFFFFF',
        primary: '#007AFF',
        secondary: '#5AC8FA',
        highlight: '#AF52DE',
        textPrimary: '#1D1D1F',
        textSecondary: '#6E6E73',
        border: '#D2D8E4',
      },
      appearance: { ...DEFAULT_APPEARANCE, shadowIntensity: 'soft', cardRadius: 'large', buttonRadius: 'pill' },
    },
  },
  {
    id: 'ios26-glass-dark',
    name: 'iOS 26 Liquid Glass (Dark)',
    description: 'Dark Apple glass surfaces with inner highlight rims above deep cobalt, ice cyan, and ultraviolet motion.',
    config: {
      presetId: 'ios26-glass-dark',
      name: 'iOS 26 Liquid Glass (Dark)',
      colors: {
        mainBg: '#060913',
        sectionBg: '#0B1120',
        cardBg: '#121B30',
        primary: '#0A84FF',
        secondary: '#64D2FF',
        highlight: '#BF5AF2',
        textPrimary: '#F5F5F7',
        textSecondary: '#9898A6',
        border: '#273552',
      },
      appearance: { ...DEFAULT_APPEARANCE, cardRadius: 'large', buttonRadius: 'pill', gradientIntensity: 'vivid' },
    },
  },
  {
    id: 'ios18-iridescence',
    name: 'iOS 18 Pro Iridescence',
    description: 'Sweeping titanium-indigo, magenta, and ruby gradients rotating like the iPhone 16 Pro wallpaper.',
    config: {
      presetId: 'ios18-iridescence',
      name: 'iOS 18 Pro Iridescence',
      colors: {
        mainBg: '#07080F',
        sectionBg: '#0D101B',
        cardBg: '#14182B',
        primary: '#FF375F',
        secondary: '#5E5CE6',
        highlight: '#64D2FF',
        textPrimary: '#FFFFFF',
        textSecondary: '#A1A6C2',
        border: '#2A2F4A',
      },
      appearance: { ...DEFAULT_APPEARANCE, gradientIntensity: 'vivid' },
    },
  },
  {
    id: 'apple-intelligence',
    name: 'Apple Intelligence Glow',
    description: 'Siri prism-spectrum perimeter halo and soft neural aura in orchid, coral-pink, and icy cyan.',
    config: {
      presetId: 'apple-intelligence',
      name: 'Apple Intelligence Glow',
      colors: {
        mainBg: '#05050A',
        sectionBg: '#0B0B14',
        cardBg: '#151524',
        primary: '#C084FC',
        secondary: '#38BDF8',
        highlight: '#FB7185',
        textPrimary: '#F8FAFC',
        textSecondary: '#A5A8C0',
        border: '#2B2B45',
      },
      appearance: { ...DEFAULT_APPEARANCE, borderStyle: 'glow', gradientIntensity: 'vivid' },
    },
  },
  {
    id: 'ios-astronomy',
    name: 'iOS Astronomy Earth',
    description: 'Deep space twinkling stars above a glowing blue orbital horizon inspired by the iOS Lock Screen.',
    config: {
      presetId: 'ios-astronomy',
      name: 'iOS Astronomy Earth',
      colors: {
        mainBg: '#03060E',
        sectionBg: '#070C1A',
        cardBg: '#0D1528',
        primary: '#38BDF8',
        secondary: '#0A84FF',
        highlight: '#30D158',
        textPrimary: '#F8FAFC',
        textSecondary: '#8CA3C7',
        border: '#1B2D4F',
      },
      appearance: { ...DEFAULT_APPEARANCE, gradientIntensity: 'balanced' },
    },
  },
  {
    id: 'ios-weather',
    name: 'iOS Weather Twilight',
    description: 'Calm diagonal mist streaks and soft cerulean atmospheric depth behind Apple Weather glass cards.',
    config: {
      presetId: 'ios-weather',
      name: 'iOS Weather Twilight',
      colors: {
        mainBg: '#0A1624',
        sectionBg: '#102033',
        cardBg: '#142942',
        primary: '#64D2FF',
        secondary: '#0A84FF',
        highlight: '#FFD60A',
        textPrimary: '#F0F8FF',
        textSecondary: '#9AB8D9',
        border: '#234266',
      },
      appearance: { ...DEFAULT_APPEARANCE, shadowIntensity: 'soft' },
    },
  },
  {
    id: 'iphone-titanium',
    name: 'iPhone Desert Titanium',
    description: 'Warm brushed desert-titanium metallic finish with slow diagonal specular sheen and iOS graphite surfaces.',
    config: {
      presetId: 'iphone-titanium',
      name: 'iPhone Desert Titanium',
      colors: {
        mainBg: '#141312',
        sectionBg: '#1C1A18',
        cardBg: '#24221F',
        primary: '#D6B88D',
        secondary: '#8E8E93',
        highlight: '#0A84FF',
        textPrimary: '#F5F5F7',
        textSecondary: '#A8A29E',
        border: '#3A3631',
      },
      appearance: { ...DEFAULT_APPEARANCE, borderStyle: 'crisp', gradientIntensity: 'subtle' },
    },
  },
  {
    id: 'ios-standby-night',
    name: 'iOS StandBy Night',
    description: 'Zero-glare OLED black with a gentle low-light crimson & amber pulse inspired by MagSafe StandBy Mode.',
    config: {
      presetId: 'ios-standby-night',
      name: 'iOS StandBy Night',
      colors: {
        mainBg: '#000000',
        sectionBg: '#090505',
        cardBg: '#170B0B',
        primary: '#FF453A',
        secondary: '#FF9F0A',
        highlight: '#FFD60A',
        textPrimary: '#FFEAE8',
        textSecondary: '#B88985',
        border: '#3B1818',
      },
      appearance: { ...DEFAULT_APPEARANCE, borderStyle: 'crisp', gradientIntensity: 'subtle' },
    },
  },
]

export const DEFAULT_THEME: ThemeConfig = cloneThemeConfig(THEME_PRESETS[0].config)

export function cloneThemeConfig(cfg: ThemeConfig): ThemeConfig {
  return {
    presetId: cfg.presetId,
    name: cfg.name,
    colors: { ...cfg.colors },
    appearance: { ...cfg.appearance },
  }
}

export function isValidHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value.trim())
}

export function normalizeHex(value: unknown, fallback: string): string {
  if (typeof value !== 'string') return fallback
  const trimmed = value.trim()
  if (/^#[0-9A-Fa-f]{6}$/.test(trimmed)) return trimmed.toUpperCase()
  return fallback
}

function pickEnum<T extends string>(val: unknown, allowed: readonly T[], fallback: T): T {
  return typeof val === 'string' && (allowed as readonly string[]).includes(val) ? (val as T) : fallback
}

export function sanitizeThemeConfig(input: unknown, fallback: ThemeConfig = DEFAULT_THEME): ThemeConfig {
  const base = cloneThemeConfig(fallback)
  if (!input || typeof input !== 'object') return base
  const obj = input as Record<string, unknown>

  const presetCandidate =
    typeof obj.presetId === 'string' &&
    (obj.presetId === 'custom' || THEME_PRESETS.some((p) => p.id === obj.presetId))
      ? (obj.presetId as ThemePresetId)
      : base.presetId

  const name =
    typeof obj.name === 'string' && obj.name.trim().length > 0
      ? obj.name.trim().slice(0, 60)
      : base.name

  const rawColors = (obj.colors && typeof obj.colors === 'object' ? obj.colors : {}) as Record<string, unknown>
  const colors: ThemeColors = {
    mainBg: normalizeHex(rawColors.mainBg, base.colors.mainBg),
    sectionBg: normalizeHex(rawColors.sectionBg, base.colors.sectionBg),
    cardBg: normalizeHex(rawColors.cardBg, base.colors.cardBg),
    primary: normalizeHex(rawColors.primary, base.colors.primary),
    secondary: normalizeHex(rawColors.secondary, base.colors.secondary),
    highlight: normalizeHex(rawColors.highlight, base.colors.highlight),
    textPrimary: normalizeHex(rawColors.textPrimary, base.colors.textPrimary),
    textSecondary: normalizeHex(rawColors.textSecondary, base.colors.textSecondary),
    border: normalizeHex(rawColors.border, base.colors.border),
  }

  const rawApp = (obj.appearance && typeof obj.appearance === 'object' ? obj.appearance : {}) as Record<
    string,
    unknown
  >
  const appearance: ThemeAppearance = {
    headingFont: pickEnum(rawApp.headingFont, ALLOWED_FONTS, base.appearance.headingFont),
    bodyFont: pickEnum(rawApp.bodyFont, ALLOWED_FONTS, base.appearance.bodyFont),
    buttonRadius: pickEnum(rawApp.buttonRadius, ALLOWED_BUTTON_RADII, base.appearance.buttonRadius),
    cardRadius: pickEnum(rawApp.cardRadius, ALLOWED_CARD_RADII, base.appearance.cardRadius),
    borderStyle: pickEnum(rawApp.borderStyle, ALLOWED_BORDER_STYLES, base.appearance.borderStyle),
    shadowIntensity: pickEnum(rawApp.shadowIntensity, ALLOWED_SHADOWS, base.appearance.shadowIntensity),
    gradientIntensity: pickEnum(rawApp.gradientIntensity, ALLOWED_GRADIENTS, base.appearance.gradientIntensity),
    backgroundEffects:
      typeof rawApp.backgroundEffects === 'boolean' ? rawApp.backgroundEffects : base.appearance.backgroundEffects,
    cursorLighting:
      typeof rawApp.cursorLighting === 'boolean' ? rawApp.cursorLighting : base.appearance.cursorLighting,
    animationIntensity: pickEnum(rawApp.animationIntensity, ALLOWED_ANIMATIONS, base.appearance.animationIntensity),
  }

  return { presetId: presetCandidate, name, colors, appearance }
}

export function validateThemeStrict(input: unknown): { ok: true; config: ThemeConfig } | { ok: false; error: string } {
  if (!input || typeof input !== 'object') {
    return { ok: false, error: 'Theme payload must be a JSON object.' }
  }
  const obj = input as Record<string, unknown>
  const rawColors = obj.colors as Record<string, unknown> | undefined
  if (!rawColors || typeof rawColors !== 'object') {
    return { ok: false, error: 'Missing "colors" object in theme configuration.' }
  }
  const colorKeys: (keyof ThemeColors)[] = [
    'mainBg',
    'sectionBg',
    'cardBg',
    'primary',
    'secondary',
    'highlight',
    'textPrimary',
    'textSecondary',
    'border',
  ]
  for (const key of colorKeys) {
    if (!isValidHexColor(rawColors[key])) {
      return { ok: false, error: `Invalid HEX color for "${key}" (expected #RRGGBB).` }
    }
  }
  return { ok: true, config: sanitizeThemeConfig(input) }
}

export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '')
  const num = parseInt(clean, 16)
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

export function hexToHslComponents(hex: string): string {
  const [rRaw, gRaw, bRaw] = hexToRgb(hex)
  const r = rRaw / 255
  const g = gRaw / 255
  const b = bRaw / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const l = (max + min) / 2
  let h = 0
  let s = 0
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0)
        break
      case g:
        h = (b - r) / d + 2
        break
      case b:
        h = (r - g) / d + 4
        break
    }
    h /= 6
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const v = c / 255
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(hexA: string, hexB: string): number {
  if (!isValidHexColor(hexA) || !isValidHexColor(hexB)) return 1
  const l1 = relativeLuminance(hexA)
  const l2 = relativeLuminance(hexB)
  const lighter = Math.max(l1, l2)
  const darker = Math.min(l1, l2)
  return (lighter + 0.05) / (darker + 0.05)
}

export function isLightHex(hex: string): boolean {
  return isValidHexColor(hex) ? relativeLuminance(hex) > 0.45 : false
}

export function mixHexColors(hexA: string, hexB: string, weightB: number): string {
  const [r1, g1, b1] = hexToRgb(hexA)
  const [r2, g2, b2] = hexToRgb(hexB)
  const w = Math.min(1, Math.max(0, weightB))
  const r = Math.round(r1 * (1 - w) + r2 * w)
  const g = Math.round(g1 * (1 - w) + g2 * w)
  const b = Math.round(b1 * (1 - w) + b2 * w)
  return `#${[r, g, b].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase()}`
}
