import { useMemo, useState } from 'react'
import {
  Award, BadgeCheck, BarChart3, Briefcase, Calendar, Cloud, Cpu, Database,
  ExternalLink, FileText, Layers, ShieldCheck, type LucideIcon,
} from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useContent } from '@/context/ContentContext'
import { Button } from './ui/Button'
import { TiltCard } from './ui/TiltCard'
import { cn } from '@/lib/utils'

interface CertCategoryMeta {
  id: string
  label: string
  shortLabel: string
  icon: LucideIcon
  tint: string
  pill: string
}

const certCategories: CertCategoryMeta[] = [
  {
    id: 'all',
    label: 'All Credentials',
    shortLabel: 'All',
    icon: Layers,
    tint: 'from-primary/20 to-accent/20 text-primary border-primary/25',
    pill: 'text-primary bg-primary/10 border-primary/20',
  },
  {
    id: 'cybersecurity',
    label: 'Cybersecurity',
    shortLabel: 'Security',
    icon: ShieldCheck,
    tint: 'from-rose-500/20 to-red-500/15 text-rose-500 border-rose-500/25',
    pill: 'text-rose-500 bg-rose-500/10 border-rose-500/20',
  },
  {
    id: 'ai-ml',
    label: 'AI & Machine Learning',
    shortLabel: 'AI & ML',
    icon: Cpu,
    tint: 'from-fuchsia-500/20 to-pink-500/15 text-fuchsia-400 border-fuchsia-500/25',
    pill: 'text-fuchsia-400 bg-fuchsia-500/10 border-fuchsia-500/20',
  },
  {
    id: 'business',
    label: 'Business & Leadership',
    shortLabel: 'Core & Dev',
    icon: Briefcase,
    tint: 'from-amber-500/20 to-orange-500/15 text-amber-500 border-amber-500/25',
    pill: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
  },
  {
    id: 'analytics',
    label: 'Data Analytics',
    shortLabel: 'Analytics',
    icon: BarChart3,
    tint: 'from-orange-500/20 to-rose-500/15 text-orange-400 border-orange-500/25',
    pill: 'text-orange-400 bg-orange-500/10 border-orange-500/20',
  },
  {
    id: 'database',
    label: 'Database',
    shortLabel: 'Database',
    icon: Database,
    tint: 'from-emerald-500/20 to-green-500/15 text-emerald-400 border-emerald-500/25',
    pill: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  },
  {
    id: 'cloud',
    label: 'Cloud Computing',
    shortLabel: 'Cloud',
    icon: Cloud,
    tint: 'from-pink-500/20 to-rose-500/15 text-pink-400 border-pink-500/25',
    pill: 'text-pink-400 bg-pink-500/10 border-pink-500/20',
  },
]

const metaById: Record<string, CertCategoryMeta> = Object.fromEntries(
  certCategories.map((c) => [c.id, c])
)

export function Certifications() {
  const { certifications, sections } = useContent()
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const prefersReduced = useReducedMotion()

  const sortedCerts = useMemo(
    () => [...certifications].sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0)),
    [certifications]
  )

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: sortedCerts.length }
    for (const c of sortedCerts) {
      map[c.category] = (map[c.category] || 0) + 1
    }
    return map
  }, [sortedCerts])

  const visibleTabs = useMemo(
    () => certCategories.filter((c) => c.id === 'all' || (counts[c.id] || 0) > 0),
    [counts]
  )

  const filtered = useMemo(() => {
    if (activeCategory === 'all') return sortedCerts
    return sortedCerts.filter((c) => c.category === activeCategory)
  }, [activeCategory, sortedCerts])

  const springTransition = prefersReduced
    ? { duration: 0.15 }
    : { type: 'spring' as const, bounce: 0, duration: 0.35 }

  return (
    <section id="certifications" className="py-24 bg-section/75 relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Heading */}
        <motion.div
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
          className="text-center mb-12"
        >
          <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.025em] text-foreground mb-4">
            Certifications
          </h2>

          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {sections.certificationsSubtitle}
          </p>
        </motion.div>

        {/* Apple-style Translucent Segmented Filter */}
        <div className="flex justify-center mb-12">
          <div
            role="tablist"
            aria-label="Certification categories"
            className="inline-flex flex-wrap justify-center gap-1 p-1.5 rounded-2xl border border-border/60 bg-card/70 backdrop-blur-xl shadow-lg shadow-black/5"
          >
            {visibleTabs.map((cat) => {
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
                    'relative px-3.5 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-colors duration-200 flex items-center gap-2 select-none',
                    isActive
                      ? 'text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="cert-segment-pill"
                      transition={springTransition}
                      className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary to-accent shadow-md shadow-primary/25"
                    />
                  )}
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

        {/* Credential Bento Grid */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeCategory}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {filtered.map((cert, index) => {
              const catMeta = metaById[cert.category] || certCategories[0]
              const Icon = catMeta.icon
              return (
                <motion.div
                  key={cert.id}
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.32,
                    delay: prefersReduced ? 0 : Math.min(index * 0.04, 0.25),
                    ease: [0.23, 1, 0.32, 1],
                  }}
                >
                  <TiltCard className="h-full rounded-2xl border border-border/50 bg-card/85 backdrop-blur-xl shadow-sm hover:shadow-md hover:shadow-primary/5 group">
                    {/* Specular top hairline */}
                    <div
                      className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
                      aria-hidden="true"
                    />
                    <div className="p-6 flex flex-col justify-between h-full gap-5 relative z-20">
                      <div>
                        <div className="flex items-center justify-between gap-3 mb-4">
                          <div
                            className={cn(
                              'h-11 w-11 rounded-xl bg-gradient-to-br border flex items-center justify-center flex-shrink-0 transition-[transform,box-shadow,filter] duration-300 group-hover:scale-105 group-hover:brightness-110 group-hover:shadow-[0_0_22px_-4px_currentColor]',
                              catMeta.tint
                            )}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <span
                            className={cn(
                              'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium border',
                              catMeta.pill
                            )}
                          >
                            {catMeta.shortLabel}
                          </span>
                        </div>

                        <h3 className="text-base sm:text-lg font-semibold tracking-tight leading-snug text-foreground mb-2">
                          {cert.title}
                        </h3>
                        <p className="text-sm text-primary font-medium flex items-center gap-1.5">
                          <BadgeCheck className="h-4 w-4 flex-shrink-0" />
                          <span>{cert.issuer}</span>
                        </p>
                      </div>

                      {sections.showCertMeta && (
                        <div className="pt-4 border-t border-border/50 space-y-3">
                          {(cert.issueDate || cert.credentialId) && (
                            <div className="space-y-1.5 text-xs text-muted-foreground">
                              {cert.issueDate && (
                                <div className="flex items-center gap-2">
                                  <Calendar className="h-3.5 w-3.5" />
                                  <span>
                                    Issued:{' '}
                                    {new Date(cert.issueDate).toLocaleDateString('en-US', {
                                      month: 'short',
                                      day: 'numeric',
                                      year: 'numeric',
                                    })}
                                  </span>
                                </div>
                              )}
                              {cert.credentialId && (
                                <div className="flex items-center gap-2">
                                  <FileText className="h-3.5 w-3.5" />
                                  <span>ID: {cert.credentialId}</span>
                                </div>
                              )}
                            </div>
                          )}
                          {(cert.verificationUrl || cert.imageUrl) && (
                            <div className="flex gap-2">
                              {cert.verificationUrl && (
                                <Button
                                  variant="premium"
                                  size="sm"
                                  className="flex-1 h-9"
                                  onClick={() => window.open(cert.verificationUrl, '_blank', 'noopener,noreferrer')}
                                >
                                  <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                                  Verify
                                </Button>
                              )}
                              {cert.imageUrl && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="flex-1 h-9"
                                  onClick={() => window.open(cert.imageUrl, '_blank', 'noopener,noreferrer')}
                                >
                                  <Award className="mr-1.5 h-3.5 w-3.5" />
                                  Badge
                                </Button>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </TiltCard>
                </motion.div>
              )
            })}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  )
}
