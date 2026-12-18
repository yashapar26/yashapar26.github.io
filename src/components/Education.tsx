import { Award, BookOpen, Calendar, CheckCircle2, Clock, GraduationCap, MapPin } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card'
import { TiltCard } from './ui/TiltCard'
import { useContent } from '@/context/ContentContext'
import { motion, useReducedMotion } from 'framer-motion'

export function Education() {
  const { education, sections } = useContent()
  const prefersReduced = useReducedMotion()

  const getStatusMeta = (status: string) => {
    switch (status) {
      case 'completed':
        return {
          cls: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25',
          Icon: CheckCircle2,
        }
      case 'current':
        return {
          cls: 'bg-primary/10 text-primary border-primary/25',
          Icon: BookOpen,
        }
      case 'expected':
        return {
          cls: 'bg-amber-500/10 text-amber-500 border-amber-500/25',
          Icon: Clock,
        }
      default:
        return {
          cls: 'bg-muted text-muted-foreground border-border',
          Icon: GraduationCap,
        }
    }
  }

  return (
    <section id="education" className="py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
          className="text-center mb-14"
        >
          <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.025em] text-foreground mb-4">
            Academic Background
          </h2>

          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {sections.educationSubtitle}
          </p>
        </motion.div>

        <div className="max-w-3xl mx-auto">
          {education.map((edu, index) => {
            const statusMeta = getStatusMeta(edu.status)
            const StatusIcon = statusMeta.Icon
            return (
              <motion.div
                key={edu.id}
                initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-80px' }}
                transition={{ duration: 0.5, delay: prefersReduced ? 0 : index * 0.1 }}
                className="mb-8 last:mb-0 group"
              >
                <TiltCard className="rounded-2xl border border-border/50 bg-card/90 backdrop-blur-sm shadow-md overflow-hidden relative">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-accent to-primary z-20" />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-primary via-highlight to-accent origin-top scale-y-0 group-hover:scale-y-100 group-focus-within:scale-y-100 transition-transform duration-300 ease-out z-20"
                  />

                  <Card className="border-0 bg-transparent">
                    <CardHeader className="pb-4 pt-6">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-start sm:items-center gap-3.5">
                          <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
                            <GraduationCap className="h-6 w-6 text-primary" />
                          </div>
                          <div>
                            <CardTitle className="text-xl sm:text-2xl font-bold tracking-tight leading-tight">
                              {edu.degree}
                            </CardTitle>
                            <p className="text-base text-primary font-medium mt-1">{edu.institution}</p>
                          </div>
                        </div>

                        <span
                          className={`self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${statusMeta.cls}`}
                        >
                          <StatusIcon className="h-3.5 w-3.5" />
                          <span>{edu.status.charAt(0).toUpperCase() + edu.status.slice(1)}</span>
                        </span>
                      </div>
                    </CardHeader>

                    <CardContent className="pt-2 pb-6 space-y-6 min-w-0">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-muted/40 border border-border/40 min-w-0">
                        <div className="flex items-start gap-2.5 text-sm text-muted-foreground min-w-0">
                          <MapPin className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" />
                          <span className="min-w-0 break-words leading-snug">{edu.branch}</span>
                        </div>

                        <div className="flex items-center gap-2.5 text-sm text-muted-foreground min-w-0">
                          <Calendar className="h-4 w-4 text-primary flex-shrink-0" />
                          <span className="min-w-0 break-words">{edu.duration}</span>
                        </div>

                        {edu.expectedGraduation ? (
                          <div className="flex items-center gap-2.5 text-sm text-muted-foreground min-w-0">
                            <Award className="h-4 w-4 text-primary flex-shrink-0" />
                            <span className="min-w-0 break-words">Expected: {edu.expectedGraduation}</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2.5 text-sm text-muted-foreground min-w-0">
                            <Award className="h-4 w-4 text-primary flex-shrink-0" />
                            <span>Completed</span>
                          </div>
                        )}
                      </div>

                      {edu.cgpa && (
                        <div className="p-3 bg-gradient-to-r from-primary/10 to-accent/10 rounded-lg border border-primary/20">
                          <p className="text-xs text-muted-foreground">Current CGPA</p>
                          <p className="text-xl font-bold text-primary">{edu.cgpa}</p>
                        </div>
                      )}

                      {edu.achievements && edu.achievements.length > 0 && (
                        <div>
                          <h4 className="font-semibold text-xs uppercase tracking-wider text-muted-foreground mb-3">
                            Coursework &amp; Activities
                          </h4>
                          <ul className="space-y-2.5">
                            {edu.achievements.map((achievement, achIndex) => (
                              <li key={achIndex} className="flex items-start gap-3 text-sm text-foreground/90">
                                <div className="h-1.5 w-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
                                <span className="leading-relaxed">{achievement}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TiltCard>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
