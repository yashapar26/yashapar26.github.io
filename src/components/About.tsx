import { Card, CardContent } from './ui/Card'
import { TiltCard } from './ui/TiltCard'
import { StatCounters } from './ui/StatCounters'
import {
  Award, BookOpen, Briefcase, Calendar, Code2, MapPin, Target, Users,
  type LucideIcon,
} from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { useContent, type AboutIconKey } from '@/context/ContentContext'

const iconMap: Record<AboutIconKey, LucideIcon> = {
  book: BookOpen,
  map: MapPin,
  calendar: Calendar,
  award: Award,
  target: Target,
  users: Users,
  code: Code2,
  briefcase: Briefcase,
}

export function About() {
  const { about } = useContent()
  const prefersReduced = useReducedMotion()

  return (
    <section id="about" className="py-24 bg-section/75">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
          className="text-center mb-14"
        >
          <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.025em] text-foreground mb-4">
            About
          </h2>

          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {about.subtitle}
          </p>
        </motion.div>

        {/* Animated Metric Stat Counters */}
        <StatCounters />

        {about.infoCards.length > 0 && (
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
            {about.infoCards.map((info, index) => {
              const Icon = iconMap[info.icon] || BookOpen
              return (
                <motion.div
                  key={info.id}
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-80px' }}
                  transition={{
                    duration: 0.42,
                    delay: prefersReduced ? 0 : index * 0.04,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <TiltCard className="rounded-2xl border border-border/50 bg-card/80 backdrop-blur-sm h-full">
                    <Card className="text-center h-full border-0 bg-transparent">
                      <CardContent className="p-6">
                        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/15 to-accent/15 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                          <Icon className="h-5 w-5 text-primary" />
                        </div>
                        <h3 className="font-semibold text-base mb-1.5">{info.label}</h3>
                        <p className="text-foreground font-medium text-sm mb-1">{info.value}</p>
                        <p className="text-xs text-muted-foreground">{info.sub}</p>
                      </CardContent>
                    </Card>
                  </TiltCard>
                </motion.div>
              )
            })}
          </div>
        )}

        <div className="grid lg:grid-cols-2 gap-12 items-start mb-14">
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6 }}
          >
            <h3 className="text-2xl font-bold tracking-tight mb-5">{about.summaryTitle}</h3>
            <div className="space-y-4 text-muted-foreground leading-relaxed">
              {about.summaryParagraphs.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>

            {about.interests.length > 0 && (
              <div className="mt-8">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3.5">
                  {about.interestsTitle}
                </h4>
                <div className="flex flex-wrap gap-2">
                  {about.interests.map((interest) => (
                    <span
                      key={interest}
                      className="px-3 py-1.5 rounded-lg bg-primary/10 text-primary text-xs sm:text-sm font-medium border border-primary/20"
                    >
                      {interest}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </motion.div>

          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.6, delay: prefersReduced ? 0 : 0.1 }}
          >
            <h3 className="text-2xl font-bold tracking-tight mb-5">{about.approachTitle}</h3>
            <div className="space-y-5">
              {about.approachPoints.map((point) => {
                const Icon = iconMap[point.icon] || Target
                return (
                  <div key={point.id} className="flex gap-4">
                    <div className="flex-shrink-0 h-10 w-10 rounded-xl bg-gradient-to-br from-primary/15 to-accent/15 border border-primary/20 flex items-center justify-center">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h4 className="font-semibold text-base mb-1">{point.title}</h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">{point.description}</p>
                    </div>
                  </div>
                )
              })}
            </div>

            {about.currentFocusText && (
              <div className="mt-8 p-6 bg-card/75 backdrop-blur-xl rounded-2xl border border-border/50">
                <h4 className="font-semibold text-base mb-2">{about.currentFocusTitle}</h4>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {about.currentFocusText}
                </p>
              </div>
            )}
          </motion.div>
        </div>

        {about.closingStatement && (
          <div className="text-center mt-12">
            <p className="text-muted-foreground max-w-3xl mx-auto text-base leading-relaxed">
              {about.closingStatement}
            </p>
          </div>
        )}
      </div>
    </section>
  )
}
