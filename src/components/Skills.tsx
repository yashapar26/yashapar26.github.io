import { useMemo, useState } from 'react'
import {
  BarChart3, Code2, Database, Globe, Layers, Server, Terminal, Wrench,
  type LucideIcon,
} from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useContent } from '@/context/ContentContext'
import { TiltCard } from './ui/TiltCard'
import { TechGlyph } from './ui/TechGlyph'
import { cn } from '@/lib/utils'

interface SkillCategoryMeta {
  id: string
  label: string
  shortLabel: string
  icon: LucideIcon
  accent: string
}

const categories: SkillCategoryMeta[] = [
  { id: 'all', label: 'All Domains', shortLabel: 'All', icon: Layers, accent: 'from-primary to-accent' },
  { id: 'languages', label: 'Programming Languages', shortLabel: 'Languages', icon: Code2, accent: 'from-rose-500 to-orange-500' },
  { id: 'frontend', label: 'Frontend Development', shortLabel: 'Frontend', icon: Globe, accent: 'from-pink-500 to-rose-500' },
  { id: 'backend', label: 'Backend Development', shortLabel: 'Backend', icon: Server, accent: 'from-emerald-500 to-green-500' },
  { id: 'databases', label: 'Databases', shortLabel: 'Databases', icon: Database, accent: 'from-fuchsia-500 to-pink-500' },
  { id: 'analytics', label: 'Data Analytics', shortLabel: 'Analytics', icon: BarChart3, accent: 'from-amber-500 to-orange-500' },
  { id: 'tools', label: 'Developer Tools', shortLabel: 'Tools', icon: Wrench, accent: 'from-zinc-400 to-stone-500' },
]

const categoryLabelMap: Record<string, SkillCategoryMeta> = Object.fromEntries(
  categories.map((c) => [c.id, c])
)

const levelConfig: Record<string, { segments: number; label: string; dot: string; badge: string }> = {
  expert: {
    segments: 4,
    label: 'Expert',
    dot: 'bg-emerald-500',
    badge: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
  },
  advanced: {
    segments: 3,
    label: 'Advanced',
    dot: 'bg-rose-500',
    badge: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/25',
  },
  intermediate: {
    segments: 2,
    label: 'Intermediate',
    dot: 'bg-orange-500',
    badge: 'text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/25',
  },
  beginner: {
    segments: 1,
    label: 'Foundational',
    dot: 'bg-zinc-400',
    badge: 'text-muted-foreground bg-muted/60 border-border/60',
  },
}

export function Skills() {
  const { skills: skillsData, sections } = useContent()
  const [activeCategory, setActiveCategory] = useState<string>('languages')
  const prefersReduced = useReducedMotion()

  const filteredSkills = useMemo(() => {
    if (activeCategory === 'all') return skillsData
    return skillsData.filter((s) => s.category === activeCategory)
  }, [activeCategory, skillsData])

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: skillsData.length }
    for (const s of skillsData) {
      map[s.category] = (map[s.category] || 0) + 1
    }
    return map
  }, [skillsData])

  const springTransition = prefersReduced
    ? { duration: 0.15 }
    : { type: 'spring' as const, bounce: 0, duration: 0.35 }

  return (
    <section id="skills" className="py-24 relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Editorial Heading */}
        <motion.div
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
          className="text-center mb-12"
        >
          <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.025em] text-foreground mb-4">
            Technical Skills
          </h2>

          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {sections.skillsSubtitle}
          </p>
        </motion.div>

        {/* Apple-style Translucent Segmented Control */}
        <div className="flex justify-center mb-12">
          <div
            role="tablist"
            aria-label="Skill categories"
            className="inline-flex flex-wrap justify-center gap-1 p-1.5 rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl shadow-lg shadow-black/5"
          >
            {categories.map((cat) => {
              const isActive = activeCategory === cat.id
              const Icon = cat.icon
              const count = counts[cat.id] || 0
              return (
                <motion.button
                  key={cat.id}
                  role="tab"
                  aria-selected={isActive}
                  whileTap={prefersReduced ? undefined : { scale: 0.97 }}
                  onClick={() => setActiveCategory(cat.id)}
                  className={cn(
                    'relative px-3.5 sm:px-4 pt-2 pb-2.5 md:py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors duration-200 flex items-center gap-2 select-none',
                    isActive
                      ? 'text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="skills-segment-pill"
                      transition={springTransition}
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary to-accent shadow-md shadow-primary/25"
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className={cn(
                      'md:hidden pointer-events-none absolute bottom-1 left-3 right-3 h-[2px] rounded-full bg-white/95 transition-transform duration-200 origin-center z-10',
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    )}
                  />
                  <Icon className="relative z-10 h-3.5 w-3.5 flex-shrink-0" />
                  <span className="relative z-10 hidden md:inline">{cat.label}</span>
                  <span className="relative z-10 md:hidden">{cat.shortLabel}</span>
                  <span
                    className={cn(
                      'relative z-10 text-[10px] font-mono px-1.5 py-0.5 rounded-md transition-colors',
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-muted/80 text-muted-foreground'
                    )}
                  >
                    {count}
                  </span>
                </motion.button>
              )
            })}
          </div>
        </div>

        {/* Bento Skill Grid */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategory}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
          >
            {filteredSkills.map((skill, index) => {
              const catMeta = categoryLabelMap[skill.category] || categories[1]
              const CatIcon = catMeta.icon
              const lvl = levelConfig[skill.level || 'intermediate'] || levelConfig.intermediate

              return (
                <motion.div
                  key={skill.id}
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.32,
                    delay: prefersReduced ? 0 : Math.min(index * 0.035, 0.25),
                    ease: [0.23, 1, 0.32, 1],
                  }}
                >
                  <TiltCard className="h-full rounded-2xl border border-border/50 bg-card/80 backdrop-blur-xl shadow-sm hover:shadow-md hover:shadow-primary/5 group">
                    {/* Subtle specular top hairline */}
                    <div
                      className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
                      aria-hidden="true"
                    />
                    <div className="p-5 flex flex-col justify-between h-full gap-4 relative z-20">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5 min-w-0">
                          <TechGlyph
                            name={skill.name}
                            className="group-hover:border-primary/40 transition-colors"
                          />
                          <div className="min-w-0">
                            <h3 className="font-semibold text-base tracking-tight text-foreground truncate">
                              {skill.name}
                            </h3>
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                              <CatIcon className="h-3 w-3 opacity-70" />
                              <span>{catMeta.shortLabel}</span>
                            </p>
                          </div>
                        </div>

                        <span
                          className={cn(
                            'text-[11px] font-medium px-2.5 py-0.5 rounded-full border flex-shrink-0',
                            lvl.badge
                          )}
                        >
                          {lvl.label}
                        </span>
                      </div>

                      {/* 4-segment Precision Proficiency Meter */}
                      <div className="space-y-1.5">
                        <div
                          className="grid grid-cols-4 gap-1.5"
                          role="img"
                          aria-label={`Proficiency: ${lvl.label}`}
                        >
                          {[1, 2, 3, 4].map((seg) => {
                            const filled = seg <= lvl.segments
                            return (
                              <div
                                key={seg}
                                className="h-1.5 rounded-full bg-muted/80 overflow-hidden"
                              >
                                {filled && (
                                  <motion.div
                                    initial={prefersReduced ? false : { scaleX: 0 }}
                                    animate={{ scaleX: 1 }}
                                    transition={{
                                      duration: 0.45,
                                      delay: prefersReduced ? 0 : 0.08 + seg * 0.05,
                                      ease: [0.23, 1, 0.32, 1],
                                    }}
                                    style={{ transformOrigin: 'left' }}
                                    className={cn(
                                      'h-full w-full rounded-full bg-gradient-to-r',
                                      catMeta.accent
                                    )}
                                  />
                                )}
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    </div>
                  </TiltCard>
                </motion.div>
              )
            })}
          </motion.div>
        </AnimatePresence>

        {/* Skill Development Journey Card */}
        {(sections.skillsJourneyTitle || sections.skillsJourneyParagraphs.length > 0) && (
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
            className="mt-14"
          >
            <div className="max-w-4xl mx-auto rounded-3xl border border-border/50 bg-card/75 backdrop-blur-xl p-7 sm:p-9 shadow-xl relative overflow-hidden">
              <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
              <div className="flex flex-col md:flex-row md:items-center gap-6">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center flex-shrink-0 shadow-lg shadow-primary/20">
                  <Terminal className="h-6 w-6 text-white" />
                </div>
                <div className="space-y-2.5">
                  <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
                    {sections.skillsJourneyTitle}
                  </h3>
                  {sections.skillsJourneyParagraphs.map((p, i) => (
                    <p key={i} className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                      {p}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  )
}
