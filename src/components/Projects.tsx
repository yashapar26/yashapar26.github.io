import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowUpRight, ExternalLink, Github, X } from 'lucide-react'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from './ui/Card'
import { Button } from './ui/Button'
import { TiltCard } from './ui/TiltCard'
import { useContent } from '@/context/ContentContext'
import type { Project } from '@/data/projectsData'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'

function ProjectThumbnail({
  title,
  imageUrl,
  hideFallback = false,
}: {
  title: string
  imageUrl?: string
  hideFallback?: boolean
}) {
  const [imgErr, setImgErr] = useState(false)

  useEffect(() => {
    setImgErr(false)
  }, [imageUrl])

  if (hideFallback && (!imageUrl || imgErr)) return null

  const initials = title
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="aspect-video bg-gradient-to-br from-primary/20 to-accent/20 relative overflow-hidden">
      {imageUrl && !imgErr ? (
        <img
          src={imageUrl}
          alt={title}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          onError={() => setImgErr(true)}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-5xl font-bold text-primary/30 select-none">{initials || 'PR'}</div>
        </div>
      )}
    </div>
  )
}

export function Projects() {
  const { projects, sections } = useContent()
  const [selected, setSelected] = useState<Project | null>(null)
  const prefersReduced = useReducedMotion()

  const featuredProjects = projects.filter((p) => p.featured)
  const otherProjects = projects.filter((p) => !p.featured)

  useEffect(() => {
    if (!selected) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected])

  return (
    <section id="projects" className="py-24 bg-section/75">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
          className="text-center mb-14"
        >
          <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.025em] text-foreground mb-4">
            Projects
          </h2>

          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {sections.projectsSubtitle}
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-8 mb-14">
          {featuredProjects.map((project, index) => (
            <motion.div
              key={project.id}
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.5, delay: prefersReduced ? 0 : index * 0.08 }}
              className="group"
            >
              <TiltCard className="h-full rounded-2xl border border-border/50 bg-card/90 backdrop-blur-sm overflow-hidden shadow-xl">
                <Card className="h-full border-0 bg-transparent flex flex-col justify-between overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSelected(project)}
                    className="group/thumb relative w-full block text-left cursor-pointer focus-visible:outline-none rounded-t-2xl overflow-hidden"
                    aria-label={`Inspect details for ${project.title}`}
                  >
                    <ProjectThumbnail title={project.title} imageUrl={project.imageUrl} />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-20 rounded-t-2xl ring-2 ring-inset ring-primary opacity-0 group-focus-visible/thumb:opacity-100 transition-opacity"
                    />
                  </button>

                  <CardHeader>
                    <CardTitle className="text-xl tracking-tight">{project.title}</CardTitle>
                    {(project.timeframe || project.role) && (
                      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted-foreground pt-1">
                        {project.role && <span className="text-primary">{project.role}</span>}
                        {project.timeframe && project.role && <span aria-hidden="true">/</span>}
                        {project.timeframe && <span>{project.timeframe}</span>}
                      </div>
                    )}
                  </CardHeader>

                  <CardContent className="flex-1">
                    <p className="text-sm sm:text-base text-muted-foreground mb-5 leading-relaxed">
                      {project.description}
                    </p>

                    {project.achievements && project.achievements.length > 0 && (
                      <div className="mb-5">
                        <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                          What I Built
                        </h4>
                        <ul className="space-y-2">
                          {project.achievements.map((achievement, achievementIndex) => (
                            <li key={achievementIndex} className="flex items-start gap-2.5 text-sm">
                              <span className="h-1.5 w-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
                              <span>{achievement}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {project.technologies.map((tech, techIndex) => (
                        <span
                          key={techIndex}
                          className="px-2.5 py-1 rounded-lg bg-muted/70 text-foreground/85 text-xs font-medium border border-border/50"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </CardContent>

                  <CardFooter className="pt-2">
                    <div className="flex flex-wrap gap-2.5 w-full">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 h-10"
                        onClick={() => setSelected(project)}
                      >
                        Details
                        <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" />
                      </Button>
                      {project.githubUrl && (
                        <Button
                          variant="premium"
                          size="sm"
                          className="flex-1 h-10"
                          onClick={() => window.open(project.githubUrl, '_blank', 'noopener,noreferrer')}
                        >
                          <Github className="mr-1.5 h-4 w-4" />
                          Source Code
                        </Button>
                      )}
                      {project.liveUrl && (
                        <Button
                          variant="default"
                          size="sm"
                          className="flex-1 h-10"
                          onClick={() => window.open(project.liveUrl, '_blank', 'noopener,noreferrer')}
                        >
                          <ExternalLink className="mr-1.5 h-4 w-4" />
                          Live Demo
                        </Button>
                      )}
                    </div>
                  </CardFooter>
                </Card>
              </TiltCard>
            </motion.div>
          ))}
        </div>

        {otherProjects.length > 0 && (
          <motion.div
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.5, delay: prefersReduced ? 0 : 0.15 }}
          >
            <h3 className="text-xl font-semibold tracking-tight text-center mb-6 text-foreground">
              Other Projects
            </h3>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {otherProjects.map((project, index) => (
                <motion.div
                  key={project.id}
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ duration: 0.4, delay: prefersReduced ? 0 : index * 0.05 }}
                  className="group"
                >
                  <TiltCard className="h-full rounded-2xl border border-border/50 bg-card/90 backdrop-blur-sm overflow-hidden">
                    <Card className="h-full border-0 bg-transparent flex flex-col justify-between overflow-hidden">
                      <ProjectThumbnail title={project.title} imageUrl={project.imageUrl} hideFallback />
                      <CardHeader className="pb-2">
                        <CardTitle className="text-lg tracking-tight">{project.title}</CardTitle>
                        {project.role && (
                          <p className="text-xs text-primary font-medium">{project.role}</p>
                        )}
                      </CardHeader>

                      <CardContent className="pt-0">
                        <p className="text-sm text-muted-foreground mb-4 line-clamp-3 leading-relaxed">
                          {project.description}
                        </p>

                        <div className="flex flex-wrap gap-1.5">
                          {project.technologies.slice(0, 4).map((tech, techIndex) => (
                            <span
                              key={techIndex}
                              className="px-2.5 py-0.5 rounded-md bg-muted/70 text-muted-foreground text-xs border border-border/40"
                            >
                              {tech}
                            </span>
                          ))}
                          {project.technologies.length > 4 && (
                            <span className="px-2.5 py-0.5 rounded-md bg-muted/70 text-muted-foreground text-xs">
                              +{project.technologies.length - 4}
                            </span>
                          )}
                        </div>
                      </CardContent>

                      <CardFooter className="pt-2">
                        <div className="flex gap-2 w-full">
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 h-9"
                            onClick={() => setSelected(project)}
                          >
                            Details
                          </Button>
                          {project.githubUrl && (
                            <Button
                              variant="premium"
                              size="sm"
                              className="flex-1 h-9"
                              onClick={() => window.open(project.githubUrl, '_blank', 'noopener,noreferrer')}
                            >
                              <Github className="mr-1.5 h-3.5 w-3.5" />
                              Code
                            </Button>
                          )}
                          {project.liveUrl && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 h-9"
                              onClick={() => window.open(project.liveUrl, '_blank', 'noopener,noreferrer')}
                            >
                              <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                              Demo
                            </Button>
                          )}
                        </div>
                      </CardFooter>
                    </Card>
                  </TiltCard>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}
      </div>

      {/* Case Study Detail Modal rendered into document.body so it sits cleanly above sticky navbar */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {selected && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
                onClick={() => setSelected(null)}
              >
                <motion.div
                  initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
                  transition={{ type: 'spring', bounce: 0, duration: 0.3 }}
                  className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-border/60 bg-card/95 backdrop-blur-xl shadow-2xl"
                  onClick={(e) => e.stopPropagation()}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="project-modal-title"
                >
              <div className="relative">
                <ProjectThumbnail title={selected.title} imageUrl={selected.imageUrl} />
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="absolute top-3 right-3 h-9 w-9 rounded-full bg-background/85 backdrop-blur-md border border-border/60 flex items-center justify-center text-foreground hover:bg-background transition-colors"
                  aria-label="Close project details"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-6 sm:p-8 space-y-5">
                <div>
                  {(selected.role || selected.timeframe) && (
                    <p className="text-xs font-medium text-primary mb-1.5">
                      {[selected.role, selected.timeframe].filter(Boolean).join(' · ')}
                    </p>
                  )}
                  <h3 id="project-modal-title" className="text-2xl font-bold tracking-tight">
                    {selected.title}
                  </h3>
                </div>

                <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                  {selected.description}
                </p>

                {selected.achievements && selected.achievements.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                      What Was Built
                    </h4>
                    <ul className="space-y-2">
                      {selected.achievements.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-sm">
                          <span className="h-1.5 w-1.5 rounded-full bg-primary mt-2 flex-shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
                    Technology Stack
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selected.technologies.map((tech, idx) => (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-lg bg-primary/10 text-primary text-xs font-medium border border-primary/20"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-2 border-t border-border/50">
                  {selected.githubUrl && (
                    <Button
                      variant="default"
                      size="sm"
                      className="flex-1 h-10"
                      onClick={() => window.open(selected.githubUrl, '_blank', 'noopener,noreferrer')}
                    >
                      <Github className="mr-2 h-4 w-4" />
                      View Repository
                    </Button>
                  )}
                  {selected.liveUrl && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1 h-10"
                      onClick={() => window.open(selected.liveUrl, '_blank', 'noopener,noreferrer')}
                    >
                      <ExternalLink className="mr-2 h-4 w-4" />
                      Open Live Demo
                    </Button>
                  )}
                </div>
              </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  )
}
