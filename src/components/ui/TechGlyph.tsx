import { cn } from '@/lib/utils'

interface GlyphSpec {
  code: string
  tone: string
}

const TECH_GLYPHS: Record<string, GlyphSpec> = {
  python: { code: 'Py', tone: 'text-amber-500 bg-amber-500/10 border-amber-500/25' },
  c: { code: 'C', tone: 'text-rose-500 bg-rose-500/10 border-rose-500/25' },
  'c++': { code: 'C++', tone: 'text-pink-500 bg-pink-500/10 border-pink-500/25' },
  java: { code: 'Jv', tone: 'text-orange-500 bg-orange-500/10 border-orange-500/25' },
  javascript: { code: 'JS', tone: 'text-amber-500 bg-amber-500/10 border-amber-500/25' },
  typescript: { code: 'TS', tone: 'text-rose-400 bg-rose-500/10 border-rose-500/25' },
  html: { code: 'H5', tone: 'text-orange-500 bg-orange-500/10 border-orange-500/25' },
  css: { code: 'CSS', tone: 'text-pink-400 bg-pink-500/10 border-pink-500/25' },
  'react.js': { code: 'Re', tone: 'text-rose-400 bg-rose-500/10 border-rose-500/25' },
  react: { code: 'Re', tone: 'text-rose-400 bg-rose-500/10 border-rose-500/25' },
  jsx: { code: 'JSX', tone: 'text-orange-400 bg-orange-500/10 border-orange-500/25' },
  'node.js': { code: 'Nd', tone: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/25' },
  'express.js': { code: 'Ex', tone: 'text-zinc-300 bg-zinc-500/10 border-zinc-500/25' },
  django: { code: 'Dj', tone: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/25' },
  flask: { code: 'Fl', tone: 'text-zinc-300 bg-zinc-500/10 border-zinc-500/25' },
  sql: { code: 'SQL', tone: 'text-fuchsia-400 bg-fuchsia-500/10 border-fuchsia-500/25' },
  mysql: { code: 'My', tone: 'text-orange-500 bg-orange-500/10 border-orange-500/25' },
  mongodb: { code: 'Db', tone: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/25' },
  'power bi': { code: 'BI', tone: 'text-amber-500 bg-amber-500/10 border-amber-500/25' },
  'microsoft excel': { code: 'XLS', tone: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/25' },
  'data analytics': { code: 'DA', tone: 'text-pink-400 bg-pink-500/10 border-pink-500/25' },
  git: { code: 'Git', tone: 'text-orange-500 bg-orange-500/10 border-orange-500/25' },
  github: { code: 'GH', tone: 'text-foreground bg-muted border-border' },
  'tailwind css': { code: 'TW', tone: 'text-rose-400 bg-rose-500/10 border-rose-500/25' },
}

export function TechGlyph({ name, className }: { name: string; className?: string }) {
  const key = name.trim().toLowerCase()
  const matched = TECH_GLYPHS[key]
  const code =
    matched?.code ||
    name
      .replace(/[^a-zA-Z0-9+]/g, '')
      .slice(0, 3)
      .toUpperCase() ||
    'DEV'
  const tone = matched?.tone || 'text-primary bg-primary/10 border-primary/25'

  return (
    <div
      className={cn(
        'h-11 w-11 rounded-xl border flex items-center justify-center font-mono text-xs font-bold tracking-tight flex-shrink-0 select-none',
        tone,
        className
      )}
      aria-hidden="true"
    >
      {code}
    </div>
  )
}
