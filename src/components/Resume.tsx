import { useEffect, useState } from 'react'
import { Download, Eye, FileText, Printer } from 'lucide-react'
import { Button } from './ui/Button'
import { Card, CardFooter } from './ui/Card'
import { TiltCard } from './ui/TiltCard'
import { motion, useReducedMotion } from 'framer-motion'
import { useContent } from '@/context/ContentContext'

const levelRank: Record<string, number> = {
  expert: 4,
  advanced: 3,
  intermediate: 2,
  beginner: 1,
}

export function Resume() {
  const { profile, contact, skills, projects, education, certifications, resumeFile, sections } = useContent()
  const [photoFailed, setPhotoFailed] = useState(false)
  const prefersReduced = useReducedMotion()

  useEffect(() => {
    setPhotoFailed(false)
  }, [profile.photo])

  const topSkills = [...skills]
    .sort((a, b) => (levelRank[b.level ?? ''] ?? 0) - (levelRank[a.level ?? ''] ?? 0))
    .slice(0, 8)
  const resumePath = resumeFile || '/files/Yash_Apar_Resume.pdf'

  const handleDownload = () => {
    const link = document.createElement('a')
    link.href = resumePath
    link.download = `${profile.name.replace(/\s+/g, '_')}_Resume.pdf`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleView = () => {
    window.open(resumePath, '_blank', 'noopener,noreferrer')
  }

  return (
    <section id="resume" className="py-24 bg-section/75">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
          className="text-center mb-14"
        >
          <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.025em] text-foreground mb-4">
            Resume
          </h2>

          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {sections.resumeSubtitle}
          </p>
        </motion.div>

        <motion.div
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, delay: prefersReduced ? 0 : 0.1 }}
          className="max-w-4xl mx-auto"
        >
          <TiltCard className="group relative rounded-2xl border border-border/50 hover:border-primary/35 bg-card/90 backdrop-blur-xl overflow-hidden shadow-2xl transition-colors duration-300">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent opacity-40 group-hover:opacity-100 transition-opacity duration-300 z-20"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-0 w-1/2 h-[2px] bg-gradient-to-r from-transparent via-accent to-transparent -translate-x-full group-hover:translate-x-[200%] transition-transform duration-700 ease-out z-20"
            />
            <Card className="overflow-hidden border-0 bg-transparent">
              {/* Structured Live Resume Document Sheet */}
              <div className="p-5 sm:p-10 space-y-8 bg-gradient-to-b from-card/40 to-background/60">
                {/* Document Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-6 border-b border-border/60">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center overflow-hidden ring-2 ring-primary/25 flex-shrink-0">
                      {photoFailed ? (
                        <FileText className="h-8 w-8 text-white" />
                      ) : (
                        <img
                          src={profile.photo}
                          alt={profile.name}
                          className="h-full w-full object-cover"
                          onError={() => setPhotoFailed(true)}
                        />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xl sm:text-2xl font-bold tracking-tight break-words">{profile.name}</h3>
                      <p className="text-sm text-primary font-medium break-words">{profile.title}</p>
                      <p className="text-xs text-muted-foreground mt-1 break-words">{contact.location}</p>
                    </div>
                  </div>
                  <div className="min-w-0 text-xs text-muted-foreground sm:text-right space-y-1 font-mono break-all sm:break-normal">
                    <p>{contact.email}</p>
                    <p>{contact.phone}</p>
                    <p>{contact.github}</p>
                  </div>
                </div>

                {/* Two-Column Document Body */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Education & Certifications */}
                  <div className="space-y-6 min-w-0">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                        Education
                      </h4>
                      <div className="space-y-3">
                        {education.map((edu) => (
                          <div key={edu.id} className="border-l-2 border-primary/40 pl-3.5 min-w-0">
                            <p className="text-sm font-semibold leading-snug break-words">{edu.degree}</p>
                            <p className="text-xs text-primary font-medium leading-snug break-words mt-0.5">{edu.institution}</p>
                            <p className="text-xs text-muted-foreground leading-snug break-words mt-0.5">
                              {edu.branch} · {edu.duration}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                        Core Technical Stack
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {topSkills.map((skill) => (
                          <span
                            key={skill.id}
                            className="px-2.5 py-1 rounded-md bg-muted/80 text-foreground/90 text-xs font-medium border border-border/50"
                          >
                            {skill.name}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Projects & Certifications Highlights */}
                  <div className="space-y-6 min-w-0">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                        Key Projects
                      </h4>
                      <div className="space-y-3">
                        {projects.slice(0, 3).map((proj) => (
                          <div key={proj.id} className="min-w-0">
                            <p className="text-sm font-semibold leading-snug break-words">{proj.title}</p>
                            <p className="text-xs text-muted-foreground mt-0.5 leading-snug break-words">
                              {proj.technologies.slice(0, 4).join(', ')}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3">
                        Selected Credentials ({certifications.length} Total)
                      </h4>
                      <ul className="space-y-2 text-xs text-muted-foreground">
                        {certifications.slice(0, 4).map((cert) => (
                          <li key={cert.id} className="leading-snug break-words">
                            <span className="font-medium text-foreground">{cert.title}</span> · {cert.issuer}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <CardFooter className="p-6 bg-muted/30 border-t border-border/50">
                <div className="flex flex-col sm:flex-row gap-3 w-full">
                  <Button variant="premium" size="lg" className="flex-1 group" onClick={handleView}>
                    <Eye className="mr-2 h-5 w-5 group-hover:scale-110 transition-transform" />
                    View Full PDF
                  </Button>
                  <Button variant="default" size="lg" className="flex-1 group" onClick={handleDownload}>
                    <Download className="mr-2 h-5 w-5 group-hover:-translate-y-0.5 transition-transform" />
                    Download PDF
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    className="sm:w-auto"
                    onClick={() => window.print()}
                    aria-label="Print portfolio resume"
                  >
                    <Printer className="mr-2 h-4 w-4" />
                    Print
                  </Button>
                </div>
              </CardFooter>
            </Card>
          </TiltCard>

          {sections.resumeMeta && (
            <div className="mt-6 text-center text-xs font-medium text-muted-foreground">
              <p>{sections.resumeMeta}</p>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  )
}
