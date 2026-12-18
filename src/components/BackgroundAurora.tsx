import { useEffect, useRef } from 'react'
import { useTheme } from './ThemeProvider'
import type { ThemeColors, ThemePresetId } from '@/lib/theme'

const GRAIN_SVG =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.65'/%3E%3C/svg%3E\")"

export const THEME_ANIMATION_META: Record<ThemePresetId, { name: string; source: string }> = {
  'midnight-aurora': { name: 'Northern Aurora Waves', source: 'React Bits · Aurora' },
  'apple-pure': { name: 'Iridescent Daylight Silk', source: 'React Bits · Iridescence' },
  'obsidian-luxury': { name: 'Gilded Sparkles + Sheen', source: 'Aceternity · Sparkles' },
  'cyber-blue': { name: 'Grid Scan + Pulse Beams', source: 'React Bits · Grid Scan' },
  'cosmic-purple': { name: 'Nebula Galaxy + Meteors', source: 'React Bits · Galaxy' },
  'champagne-minimal': { name: 'Golden Hour Caustic + Grain', source: 'Unicorn Studio · Silk' },
  'emerald-elite': { name: 'Bioluminescent Data Streams', source: 'Aceternity · Beams' },
  'titanium-pro': { name: 'Brushed Liquid Chrome', source: 'React Bits · Chrome' },
  'soft-pastel': { name: 'Watercolor Pastel Mesh', source: 'ShaderGradient · Silk' },
  'monochrome-studio': { name: 'Radial Dot Matrix + Spotlight', source: 'Magic UI · Dot Pattern' },
  'oceanic-glass': { name: 'Dark Veil + Oceanic Ripples', source: 'React Bits · Dark Veil' },
  'sunset-creative': { name: 'Spectral Prism + Ember Bokeh', source: 'React Bits · Prism' },
  'ios26-glass-light': { name: 'Refracted Daylight Blobs', source: 'iOS 26 · VisionOS Glass' },
  'ios26-glass-dark': { name: 'Deep Sapphire Liquid Orbs', source: 'iOS 26 · Night Glass' },
  'ios18-iridescence': { name: 'Silk Ribbon Curves', source: 'iOS 18 · Pro Wallpaper' },
  'apple-intelligence': { name: 'Spectrum Edge Halo', source: 'Apple Intelligence · Siri' },
  'ios-astronomy': { name: 'Planetary Limb + Starfield', source: 'iOS Lock Screen' },
  'ios-weather': { name: 'Atmospheric Mist & Drizzle', source: 'Apple Weather UI' },
  'iphone-titanium': { name: 'Brushed Alloy Reflection', source: 'iPhone Pro Titanium' },
  'ios-standby-night': { name: 'OLED Crimson-Amber Horizon', source: 'iOS StandBy Night' },
  custom: { name: 'Adaptive Aurora Waves', source: 'Custom Palette Flow' },
}

const CANVAS_PRESETS = new Set<ThemePresetId>([
  'obsidian-luxury',
  'cyber-blue',
  'cosmic-purple',
  'emerald-elite',
  'monochrome-studio',
  'sunset-creative',
  'ios-astronomy',
  'ios-weather',
])

interface CanvasParticle {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  len: number
  phase: number
  alpha: number
  meteor?: boolean
  wait?: number
}

function seedParticles(presetId: ThemePresetId, w: number, h: number): CanvasParticle[] {
  const list: CanvasParticle[] = []
  if (presetId === 'cosmic-purple' || presetId === 'ios-astronomy') {
    const count = w < 640 ? 48 : 85
    const maxY = presetId === 'ios-astronomy' ? h * 0.84 : h
    for (let i = 0; i < count; i++) {
      list.push({
        x: Math.random() * w,
        y: Math.random() * maxY,
        r: 0.75 + Math.random() * 1.55,
        vx: presetId === 'cosmic-purple' ? (Math.random() - 0.5) * 0.16 : 0,
        vy: presetId === 'cosmic-purple' ? (Math.random() - 0.5) * 0.16 : 0,
        len: 0,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.8,
      })
    }
    if (presetId === 'cosmic-purple') {
      list.push({
        x: w * 0.15,
        y: h * 0.18,
        r: 2,
        vx: 3.4,
        vy: 1.4,
        len: 72,
        phase: 0,
        alpha: 0.9,
        meteor: true,
        wait: 70,
      })
    }
  } else if (presetId === 'ios-weather') {
    const count = w < 640 ? 22 : 42
    for (let i = 0; i < count; i++) {
      list.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.1,
        vx: -0.25,
        vy: 3.2 + Math.random() * 2.4,
        len: 18 + Math.random() * 24,
        phase: 0,
        alpha: 0.14 + Math.random() * 0.24,
      })
    }
  } else if (presetId === 'obsidian-luxury' || presetId === 'sunset-creative') {
    const count = w < 640 ? 22 : 40
    for (let i = 0; i < count; i++) {
      list.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: presetId === 'sunset-creative' ? 2 + Math.random() * 4.2 : 1 + Math.random() * 2,
        vx: (Math.random() - 0.5) * 0.14,
        vy: -(0.22 + Math.random() * 0.42),
        len: 0,
        phase: 0,
        alpha: 0.25 + Math.random() * 0.55,
      })
    }
  } else if (presetId === 'emerald-elite') {
    const count = w < 640 ? 12 : 20
    for (let i = 0; i < count; i++) {
      list.push({
        x: (i + 0.5) * (w / count),
        y: Math.random() * h,
        r: 1.5,
        vx: 0,
        vy: -(0.65 + Math.random() * 1.05),
        len: 38 + Math.random() * 54,
        phase: 0,
        alpha: 0.18 + Math.random() * 0.3,
      })
    }
  }
  return list
}

function CssThemeLayer({
  presetId,
  colors,
  animate,
  compact,
}: {
  presetId: ThemePresetId
  colors: ThemeColors
  animate: boolean
  compact: boolean
}) {
  const blur = compact ? '28px' : '64px'
  const anim = (name: string, secs: number, timing = 'ease-in-out', dir = 'normal') =>
    animate ? `${name} ${secs}s ${timing} infinite ${dir}` : 'none'

  switch (presetId) {
    case 'ios26-glass-light':
      return (
        <>
          <div
            className="absolute -top-[14%] -left-[10%] w-[58%] h-[68%]"
            style={{
              background: `${colors.secondary}55`,
              filter: `blur(${blur})`,
              animation: anim('iosLiquidMorph', 14, 'ease-in-out', 'alternate'),
            }}
          />
          <div
            className="absolute -bottom-[14%] -right-[10%] w-[56%] h-[64%]"
            style={{
              background: `${colors.highlight}35`,
              filter: `blur(${blur})`,
              animation: anim('iosLiquidMorphAlt', 17, 'ease-in-out', 'alternate'),
            }}
          />
          <div
            className="absolute top-[24%] left-[32%] w-[44%] h-[48%]"
            style={{
              background: `${colors.primary}2E`,
              filter: `blur(${blur})`,
              animation: anim('iosLiquidMorph', 20, 'ease-in-out', 'alternate-reverse'),
            }}
          />
        </>
      )

    case 'ios26-glass-dark':
      return (
        <>
          <div
            className="absolute -top-[16%] -left-[8%] w-[58%] h-[68%]"
            style={{
              background: `${colors.primary}52`,
              filter: `blur(${blur})`,
              animation: anim('iosLiquidMorph', 14, 'ease-in-out', 'alternate'),
            }}
          />
          <div
            className="absolute -bottom-[14%] -right-[8%] w-[54%] h-[66%]"
            style={{
              background: `${colors.highlight}46`,
              filter: `blur(${blur})`,
              animation: anim('iosLiquidMorphAlt', 18, 'ease-in-out', 'alternate'),
            }}
          />
          <div
            className="absolute top-[26%] left-[35%] w-[42%] h-[46%]"
            style={{
              background: `${colors.secondary}3A`,
              filter: `blur(${blur})`,
              animation: anim('iosLiquidMorph', 21, 'ease-in-out', 'alternate-reverse'),
            }}
          />
        </>
      )

    case 'ios18-iridescence':
      return (
        <>
          <div
            className="absolute left-[28%] top-[40%] w-[120%] h-[78%]"
            style={{
              background: `radial-gradient(ellipse at center, ${colors.primary}55 0%, ${colors.secondary}45 42%, transparent 72%)`,
              filter: `blur(${blur})`,
              animation: anim('iosArcRotate', 16),
            }}
          />
          <div
            className="absolute -right-[15%] -bottom-[20%] w-[72%] h-[72%]"
            style={{
              background: `radial-gradient(circle, ${colors.highlight}40, transparent 68%)`,
              filter: `blur(${blur})`,
              animation: anim('iosLiquidMorphAlt', 18, 'ease-in-out', 'alternate'),
            }}
          />
        </>
      )

    case 'apple-intelligence':
      return (
        <>
          <div
            className="absolute -inset-[18%]"
            style={{
              background: `conic-gradient(from 120deg at 50% 50%, ${colors.primary}38, ${colors.highlight}35, ${colors.secondary}38, ${colors.primary}38)`,
              filter: `blur(${compact ? '30px' : '78px'})`,
              animation: anim('iosSiriPulse', 12),
            }}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              boxShadow: `inset 0 0 32px ${colors.primary}36, inset 0 0 64px ${colors.highlight}22`,
            }}
          />
        </>
      )

    case 'ios-astronomy':
      return (
        <div
          className="absolute left-1/2 -translate-x-1/2 rounded-full"
          style={{
            bottom: compact ? '-48%' : '-44%',
            width: compact ? '135%' : '115%',
            aspectRatio: '1.8 / 1',
            background: `radial-gradient(ellipse at 50% 10%, ${colors.primary}66 0%, ${colors.secondary}33 28%, transparent 65%)`,
            boxShadow: `0 -8px 44px ${colors.primary}55`,
            filter: `blur(${compact ? '12px' : '24px'})`,
          }}
        />
      )

    case 'ios-weather':
      return (
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(70% 55% at 22% 18%, ${colors.primary}2E, transparent 65%), radial-gradient(60% 50% at 85% 80%, ${colors.secondary}2A, transparent 65%)`,
          }}
        />
      )

    case 'iphone-titanium':
      return (
        <>
          <div
            className="absolute inset-0"
            style={{
              background:
                'repeating-linear-gradient(125deg, transparent 0 40px, rgba(214, 184, 141, 0.03) 40px 42px, transparent 42px 88px)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(52% 45% at 72% 20%, ${colors.primary}2A, transparent 68%)`,
              filter: `blur(${blur})`,
            }}
          />
          {animate && (
            <div
              className="absolute -top-[35%] left-0 w-[40%] h-[175%]"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.09), transparent)',
                animation: anim('themeSweepDiag', 9),
              }}
            />
          )}
        </>
      )

    case 'ios-standby-night':
      return (
        <div
          className="absolute -inset-[10%]"
          style={{
            background: `radial-gradient(58% 44% at 50% 92%, ${colors.primary}3B, transparent 70%), radial-gradient(40% 35% at 20% 25%, ${colors.secondary}22, transparent 70%)`,
            filter: `blur(${blur})`,
            animation: anim('iosLiquidMorph', 16, 'ease-in-out', 'alternate'),
          }}
        />
      )

    case 'apple-pure':
      return (
        <>
          <div
            className="absolute -inset-[12%]"
            style={{
              background: `radial-gradient(46% 42% at 20% 22%, ${colors.secondary}33, transparent 68%)`,
              filter: `blur(${blur})`,
              animation: anim('themeAuroraA', 16),
            }}
          />
          <div
            className="absolute -inset-[12%]"
            style={{
              background: `radial-gradient(42% 38% at 82% 76%, ${colors.highlight}1C, transparent 70%)`,
              filter: `blur(${blur})`,
              animation: anim('themeAuroraB', 20),
            }}
          />
          {animate && (
            <div
              className="absolute -top-[35%] left-0 w-[44%] h-[175%]"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.72), transparent)',
                animation: anim('themeSweepDiag', 11),
              }}
            />
          )}
        </>
      )

    case 'obsidian-luxury':
      return (
        <>
          <div
            className="absolute -inset-[15%]"
            style={{
              background: `radial-gradient(45% 40% at 75% 20%, ${colors.primary}26, transparent 70%)`,
              filter: `blur(${blur})`,
              animation: anim('themeAuroraB', 16),
            }}
          />
          {animate && (
            <div
              className="absolute -top-[35%] left-0 w-[36%] h-[175%]"
              style={{
                background: `linear-gradient(90deg, transparent, ${colors.highlight}18, transparent)`,
                animation: anim('themeSweepDiag', 9.5),
              }}
            />
          )}
        </>
      )

    case 'cyber-blue':
      return (
        <>
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(to right, ${colors.primary}20 1px, transparent 1px), linear-gradient(to bottom, ${colors.primary}20 1px, transparent 1px)`,
              backgroundSize: compact ? '20px 20px' : '28px 28px',
              maskImage: 'radial-gradient(ellipse 92% 85% at 50% 45%, #000 38%, transparent 100%)',
              WebkitMaskImage: 'radial-gradient(ellipse 92% 85% at 50% 45%, #000 38%, transparent 100%)',
            }}
          />
          {animate && (
            <div
              className="absolute left-0 right-0 top-0"
              style={{
                height: compact ? '38px' : '72px',
                background: `linear-gradient(to bottom, transparent, ${colors.secondary}35, transparent)`,
                animation: anim('themeScanDown', 6.5, 'linear'),
              }}
            />
          )}
        </>
      )

    case 'cosmic-purple':
      return (
        <div
          className="absolute -inset-[20%]"
          style={{
            background: `radial-gradient(44% 40% at 32% 35%, ${colors.primary}42, transparent 68%), radial-gradient(38% 36% at 70% 68%, ${colors.secondary}36, transparent 70%)`,
            filter: `blur(${blur})`,
            animation: anim('themeAuroraA', 18),
          }}
        />
      )

    case 'champagne-minimal':
      return (
        <>
          <div
            className="absolute -inset-[15%]"
            style={{
              background: `radial-gradient(50% 45% at 78% 18%, ${colors.secondary}28, transparent 70%)`,
              filter: `blur(${blur})`,
              animation: anim('themeAuroraB', 17),
            }}
          />
          <div
            className="absolute -inset-[15%]"
            style={{
              background: `radial-gradient(46% 42% at 22% 82%, ${colors.primary}1F, transparent 70%)`,
              filter: `blur(${blur})`,
              animation: anim('themeAuroraA', 20),
            }}
          />
          <div
            className="absolute inset-0 opacity-[0.09]"
            style={{ backgroundImage: GRAIN_SVG, backgroundSize: '140px 140px' }}
          />
        </>
      )

    case 'emerald-elite':
      return (
        <>
          <div
            className="absolute -inset-[15%]"
            style={{
              background: `radial-gradient(48% 44% at 24% 22%, ${colors.primary}34, transparent 70%)`,
              filter: `blur(${blur})`,
              animation: anim('themeAuroraA', 16),
            }}
          />
          <div
            className="absolute -inset-[15%]"
            style={{
              background: `radial-gradient(42% 40% at 80% 78%, ${colors.secondary}2C, transparent 70%)`,
              filter: `blur(${blur})`,
              animation: anim('themeAuroraC', 19),
            }}
          />
        </>
      )

    case 'titanium-pro':
      return (
        <>
          <div
            className="absolute -inset-[10%] opacity-90"
            style={{
              background:
                'repeating-linear-gradient(125deg, transparent 0 42px, rgba(255,255,255,0.025) 42px 44px, transparent 44px 92px)',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(55% 45% at 50% 15%, ${colors.primary}22, transparent 70%), radial-gradient(40% 35% at 82% 82%, ${colors.highlight}16, transparent 70%)`,
            }}
          />
          {animate && (
            <div
              className="absolute -top-[35%] left-0 w-[42%] h-[175%]"
              style={{
                background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)',
                animation: anim('themeSweepDiag', 10),
              }}
            />
          )}
        </>
      )

    case 'soft-pastel':
      return (
        <>
          <div
            className="absolute -inset-[10%]"
            style={{
              background: `radial-gradient(40% 38% at 22% 28%, ${colors.primary}2B, transparent 68%)`,
              filter: `blur(${blur})`,
              animation: anim('themeAuroraA', 14),
            }}
          />
          <div
            className="absolute -inset-[10%]"
            style={{
              background: `radial-gradient(38% 36% at 78% 25%, ${colors.secondary}2E, transparent 68%)`,
              filter: `blur(${blur})`,
              animation: anim('themeAuroraB', 17),
            }}
          />
          <div
            className="absolute -inset-[10%]"
            style={{
              background: `radial-gradient(42% 35% at 52% 82%, ${colors.highlight}2E, transparent 70%)`,
              filter: `blur(${blur})`,
              animation: anim('themeAuroraC', 20),
            }}
          />
        </>
      )

    case 'monochrome-studio':
      return animate ? (
        <div
          className="absolute -top-[40%] left-0 w-[38%] h-[180%]"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.09), transparent)',
            animation: anim('themeSweepDiag', 8.5),
          }}
        />
      ) : null

    case 'oceanic-glass':
      return (
        <>
          <div
            className="absolute -inset-[15%]"
            style={{
              background: `radial-gradient(50% 36% at 32% 35%, ${colors.primary}3B, transparent 68%), radial-gradient(44% 32% at 72% 65%, ${colors.highlight}35, transparent 68%)`,
              filter: `blur(${blur})`,
              animation: anim('themeVeilWave', 13),
            }}
          />
          {animate && !compact && (
            <>
              <div
                className="absolute left-[28%] top-[48%] w-[240px] h-[240px] rounded-full border"
                style={{
                  borderColor: `${colors.secondary}40`,
                  animation: anim('themeRippleExpand', 7, 'ease-out'),
                }}
              />
              <div
                className="absolute left-[72%] top-[42%] w-[210px] h-[210px] rounded-full border"
                style={{
                  borderColor: `${colors.highlight}40`,
                  animation: 'themeRippleExpand 8.5s ease-out 2.2s infinite',
                }}
              />
            </>
          )}
        </>
      )

    case 'sunset-creative':
      return (
        <div
          className="absolute -inset-[15%]"
          style={{
            background: `radial-gradient(62% 48% at 50% 90%, ${colors.primary}45, transparent 70%), radial-gradient(45% 40% at 82% 24%, ${colors.secondary}35, transparent 70%)`,
            filter: `blur(${blur})`,
            animation: anim('themeAuroraC', 14),
          }}
        />
      )

    case 'midnight-aurora':
    case 'custom':
    default:
      return (
        <>
          <div
            className="absolute -inset-[20%]"
            style={{
              background: `radial-gradient(46% 42% at 22% 24%, ${colors.primary}45, transparent 70%)`,
              filter: `blur(${blur})`,
              animation: anim('themeAuroraA', 14),
            }}
          />
          <div
            className="absolute -inset-[20%]"
            style={{
              background: `radial-gradient(42% 40% at 80% 26%, ${colors.secondary}38, transparent 70%)`,
              filter: `blur(${blur})`,
              animation: anim('themeAuroraB', 18),
            }}
          />
          <div
            className="absolute -inset-[20%]"
            style={{
              background: `radial-gradient(48% 38% at 50% 85%, ${colors.highlight}38, transparent 72%)`,
              filter: `blur(${blur})`,
              animation: anim('themeAuroraC', 21),
            }}
          />
        </>
      )
  }
}

export function ThemeAnimatedBackdrop({
  presetId,
  colors,
  gradientOpacity = 'min(1, var(--gradient-strength, 1))',
  animate = true,
  cursorLighting = false,
  compact = false,
  className = 'fixed inset-0',
}: {
  presetId: ThemePresetId
  colors: ThemeColors
  gradientOpacity?: string | number
  animate?: boolean
  cursorLighting?: boolean
  compact?: boolean
  className?: string
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointerRef = useRef({ x: 0.5, y: 0.45, inside: false })

  const usesCanvas = CANVAS_PRESETS.has(presetId) && animate

  useEffect(() => {
    if (!usesCanvas) return
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return
    }

    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = 1
    let height = 1
    let particles: CanvasParticle[] = []

    const resize = () => {
      const rect = container.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      width = Math.max(1, Math.round(rect.width))
      height = Math.max(1, Math.round(rect.height))
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      particles = seedParticles(presetId, width, height)
    }

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(container)

    const onMove = (e: MouseEvent) => {
      if (!cursorLighting) return
      const rect = container.getBoundingClientRect()
      if (
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom
      ) {
        pointerRef.current.x = (e.clientX - rect.left) / Math.max(1, rect.width)
        pointerRef.current.y = (e.clientY - rect.top) / Math.max(1, rect.height)
        pointerRef.current.inside = true
      } else {
        pointerRef.current.inside = false
      }
    }

    if (cursorLighting) {
      window.addEventListener('mousemove', onMove, { passive: true })
    }

    let raf = 0
    let paused = document.hidden

    const scheduleFrame = () => {
      if (!paused && raf === 0) {
        raf = requestAnimationFrame(render)
      }
    }

    const onVisibility = () => {
      paused = document.hidden
      if (paused && raf !== 0) {
        cancelAnimationFrame(raf)
        raf = 0
      } else if (!paused) {
        scheduleFrame()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)

    const render = (ts: number) => {
      raf = 0
      if (paused || document.hidden) return
      ctx.clearRect(0, 0, width, height)
      const ptr = pointerRef.current

      if (presetId === 'cosmic-purple' || presetId === 'ios-astronomy') {
        for (const p of particles) {
          if (p.meteor) {
            if (p.wait && p.wait > 0) {
              p.wait--
              continue
            }
            p.x += p.vx
            p.y += p.vy
            const grad = ctx.createLinearGradient(p.x, p.y, p.x - p.len, p.y - p.len * 0.42)
            grad.addColorStop(0, colors.highlight)
            grad.addColorStop(1, 'transparent')
            ctx.strokeStyle = grad
            ctx.lineWidth = 1.6
            ctx.beginPath()
            ctx.moveTo(p.x, p.y)
            ctx.lineTo(p.x - p.len, p.y - p.len * 0.42)
            ctx.stroke()
            if (p.x > width + 100 || p.y > height + 100) {
              p.x = Math.random() * width * 0.45
              p.y = Math.random() * height * 0.35
              p.wait = 160
            }
            continue
          }
          let ox = 0
          let oy = 0
          if (cursorLighting && ptr.inside) {
            const dx = p.x - ptr.x * width
            const dy = p.y - ptr.y * height
            const dist = Math.hypot(dx, dy)
            if (dist < 110 && dist > 1) {
              const force = (1 - dist / 110) * 14
              ox = (dx / dist) * force
              oy = (dy / dist) * force
            }
          }
          p.x = (p.x + p.vx + width) % width
          p.y = (p.y + p.vy + height) % height
          const tw = 0.3 + 0.7 * Math.abs(Math.sin(ts * 0.0017 + p.phase))
          ctx.fillStyle = `rgba(248, 250, 252, ${tw})`
          ctx.beginPath()
          ctx.arc(p.x + ox, p.y + oy, p.r, 0, Math.PI * 2)
          ctx.fill()
        }
      } else if (presetId === 'ios-weather') {
        for (const p of particles) {
          p.x += p.vx * p.vy
          p.y += p.vy
          if (p.y > height + 30) {
            p.y = -30
            p.x = Math.random() * (width + 60)
          }
          ctx.strokeStyle = `rgba(100, 210, 255, ${p.alpha})`
          ctx.lineWidth = 1.1
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(p.x - p.len * 0.22, p.y + p.len)
          ctx.stroke()
        }
      } else if (presetId === 'obsidian-luxury' || presetId === 'sunset-creative') {
        for (const p of particles) {
          p.y += p.vy
          p.x += p.vx
          if (p.y < -12) {
            p.y = height + 10
            p.x = Math.random() * width
          }
          ctx.globalAlpha = p.alpha
          ctx.fillStyle =
            presetId === 'obsidian-luxury'
              ? colors.highlight
              : p.r > 4
                ? colors.secondary
                : colors.highlight
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.globalAlpha = 1
      } else if (presetId === 'emerald-elite') {
        for (const p of particles) {
          p.y += p.vy
          if (p.y + p.len < 0) p.y = height + 20
          const g = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.len)
          g.addColorStop(0, 'transparent')
          g.addColorStop(0.5, colors.secondary)
          g.addColorStop(1, 'transparent')
          ctx.globalAlpha = p.alpha
          ctx.strokeStyle = g
          ctx.lineWidth = 1.6
          ctx.beginPath()
          ctx.moveTo(p.x, p.y)
          ctx.lineTo(p.x, p.y + p.len)
          ctx.stroke()
        }
        ctx.globalAlpha = 1
      } else if (presetId === 'monochrome-studio') {
        const step = compact ? 22 : 30
        const mx = ptr.x * width
        const my = ptr.y * height
        for (let x = 14; x < width; x += step) {
          for (let y = 14; y < height; y += step) {
            const d = Math.hypot(x - mx, y - my)
            const boost = cursorLighting && ptr.inside && d < 170 ? (1 - d / 170) * 0.6 : 0
            const wave = 0.08 + 0.07 * Math.sin(ts * 0.002 + (x + y) * 0.015)
            ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.85, wave + boost)})`
            ctx.beginPath()
            ctx.arc(x, y, boost > 0.2 ? 1.8 : 1.15, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      } else if (presetId === 'cyber-blue' && cursorLighting && ptr.inside) {
        const gridSize = compact ? 20 : 28
        const gx = Math.floor((ptr.x * width) / gridSize) * gridSize
        const gy = Math.floor((ptr.y * height) / gridSize) * gridSize
        for (let dx = -2; dx <= 2; dx++) {
          for (let dy = -2; dy <= 2; dy++) {
            const dist = Math.abs(dx) + Math.abs(dy)
            if (dist > 2) continue
            ctx.fillStyle = `rgba(6, 182, 212, ${0.16 - dist * 0.045})`
            ctx.fillRect(gx + dx * gridSize + 1, gy + dy * gridSize + 1, gridSize - 2, gridSize - 2)
          }
        }
      }

      scheduleFrame()
    }

    scheduleFrame()

    return () => {
      if (raf !== 0) cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVisibility)
      ro.disconnect()
      if (cursorLighting) {
        window.removeEventListener('mousemove', onMove)
      }
    }
  }, [
    colors.highlight,
    colors.primary,
    colors.secondary,
    compact,
    cursorLighting,
    presetId,
    usesCanvas,
  ])

  return (
    <div
      ref={containerRef}
      className={`${className} pointer-events-none overflow-hidden z-0 select-none`}
      style={{ opacity: gradientOpacity }}
      aria-hidden="true"
    >
      <CssThemeLayer presetId={presetId} colors={colors} animate={animate} compact={compact} />
      {usesCanvas && (
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
      )}
    </div>
  )
}

export function BackgroundAurora() {
  const { publishedTheme } = useTheme()
  if (!publishedTheme.appearance.backgroundEffects) {
    return null
  }
  return (
    <ThemeAnimatedBackdrop
      presetId={publishedTheme.presetId}
      colors={publishedTheme.colors}
      gradientOpacity="min(1, var(--gradient-strength, 1))"
      animate={publishedTheme.appearance.animationIntensity !== 'none'}
      cursorLighting={publishedTheme.appearance.cursorLighting}
      className="fixed inset-0"
    />
  )
}
