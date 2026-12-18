import { useEffect, useState } from 'react'
import { ArrowRight, Download, Mail, Github, Linkedin } from 'lucide-react'
import { Button } from './ui/Button'
import { Avatar, AvatarImage, AvatarFallback } from './ui/Avatar'
import { Typewriter } from './ui/Typewriter'
import { useContent } from '@/context/ContentContext'
import { useTheme } from './ThemeProvider'

export function Hero() {
  const { profile, contact, hero, resumeFile, sections } = useContent()
  const { publishedTheme } = useTheme()
  const isAuroraBg = publishedTheme.appearance.backgroundEffects
  const [photoFailed, setPhotoFailed] = useState(false)

  useEffect(() => {
    setPhotoFailed(false)
  }, [profile.photo])

  const photoSrc = photoFailed ? '/images/retouch-640.webp' : profile.photo
  const resolvedPhotoSrc = photoSrc === '/images/profile.webp' ? '/images/profile-640.webp' : photoSrc
  const initials = profile.name
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  const social = (value: string) => (value.startsWith('http') ? value : `https://${value}`)
  const handle = (value: string) => value.split('/').filter(Boolean).pop() || value
  const resumeHref = resumeFile || '/files/Yash_Apar_Resume.pdf'

  const handleDownloadResume = () => {
    const link = document.createElement('a')
    link.href = resumeHref
    link.download = `${profile.name.replace(/\s+/g, '_')}_Resume.pdf`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const scrollTo = (href: string) => {
    document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <section
      id="home"
      className="relative min-h-[92vh] flex items-center justify-center overflow-hidden"
    >
      {/* Aurora Ambient Background (shown for Midnight Aurora / Dark Aurora style) */}
      {isAuroraBg && (
        <>
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/20 to-background/60 pointer-events-none" />
          <div
            className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[32rem] h-[32rem] md:w-[42rem] md:h-[42rem] bg-gradient-to-r from-primary/15 via-accent/15 to-highlight/15 rounded-full blur-[110px] pointer-events-none animate-pulse-glow"
            style={{ opacity: 'var(--gradient-strength, 1)' }}
          />
        </>
      )}

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-24 pb-16">
        <div className="flex flex-col-reverse lg:flex-row items-center justify-between gap-12 lg:gap-16">

          {/* Text Content */}
          <div className="flex flex-col items-center lg:items-start text-center lg:text-left lg:max-w-2xl">
            {/* Status badge */}
            {hero.availabilityText && (
              <div className="mb-6">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-xs sm:text-sm font-medium">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  {hero.availabilityText}
                </span>
              </div>
            )}

            {/* Main heading */}
            <h1 className="text-5xl md:text-6xl xl:text-7xl font-bold tracking-[-0.03em] mb-4 leading-[1.08] text-foreground">
              {profile.name}
            </h1>

            {/* Dynamic Typewriter Role */}
            {hero.typewriterRoles.length > 0 && (
              <div className="text-xl sm:text-2xl md:text-3xl font-semibold text-foreground mb-5 leading-snug flex flex-wrap items-center justify-center lg:justify-start gap-2 min-h-[2.5rem]">
                <span className="text-muted-foreground">{hero.rolePrefix}</span>
                <Typewriter words={hero.typewriterRoles} />
              </div>
            )}

            {hero.tagline && (
              <p className="text-base sm:text-lg text-foreground/90 font-medium mb-3 leading-relaxed max-w-xl text-center lg:text-left">
                {hero.tagline}
              </p>
            )}

            {hero.bio && (
              <p className="text-sm sm:text-base md:text-lg text-muted-foreground mb-8 max-w-xl leading-relaxed">
                {hero.bio}
              </p>
            )}

            {/* Social links */}
            <div className="flex flex-wrap justify-center lg:justify-start gap-5 mb-8">
              <a
                href={social(contact.github)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors group"
              >
                <Github className="h-4 w-4 group-hover:scale-110 transition-transform" aria-hidden="true" />
                <span className="sr-only">GitHub: </span>
                <span>{handle(contact.github)}</span>
              </a>
              <a
                href={social(contact.linkedin)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors group"
              >
                <Linkedin className="h-4 w-4 group-hover:scale-110 transition-transform" aria-hidden="true" />
                <span className="sr-only">LinkedIn: </span>
                <span>{handle(contact.linkedin)}</span>
              </a>
              <a
                href={`mailto:${contact.email}`}
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors group"
              >
                <Mail className="h-4 w-4 group-hover:scale-110 transition-transform" aria-hidden="true" />
                <span className="sr-only">Email: </span>
                <span>{contact.email}</span>
              </a>
            </div>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row gap-3.5 justify-center lg:justify-start w-full sm:w-auto">
              {sections.visibility.projects && (
                <Button
                  variant="default"
                  size="lg"
                  className="group"
                  onClick={() => scrollTo('#projects')}
                  id="hero-explore-btn"
                >
                  {hero.primaryCtaLabel}
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              )}

              <Button
                variant="outline"
                size="lg"
                className="group"
                onClick={handleDownloadResume}
                id="hero-download-btn"
              >
                <Download className="mr-2 h-5 w-5 group-hover:-translate-y-0.5 transition-transform" />
                {hero.secondaryCtaLabel}
              </Button>

              {sections.visibility.contact && (
                <Button
                  variant="premium"
                  size="lg"
                  className="group"
                  onClick={() => scrollTo('#contact')}
                  id="hero-contact-btn"
                >
                  <Mail className="mr-2 h-5 w-5" />
                  {hero.tertiaryCtaLabel}
                </Button>
              )}
            </div>
          </div>

          {/* Profile Image */}
          <div className="relative flex-shrink-0">
            <div className="relative">
              {/* Glow ring */}
              <div className="absolute -inset-6 bg-gradient-to-r from-primary/20 via-accent/20 to-primary/20 rounded-full blur-2xl animate-glow" />

              {/* Avatar */}
              <Avatar className="relative h-64 w-64 md:h-80 md:w-80 ring-4 ring-background shadow-2xl shadow-primary/20">
                <AvatarImage
                  key={resolvedPhotoSrc}
                  src={resolvedPhotoSrc}
                  width={320}
                  height={320}
                  decoding="sync"
                  fetchPriority="high"
                  alt={`${profile.name}, ${profile.title}`}
                  className="object-cover"
                  onError={() => {
                    if (!photoFailed) setPhotoFailed(true)
                  }}
                />
                <AvatarFallback className="text-5xl font-bold bg-gradient-to-br from-primary to-accent text-white">
                  {initials || 'YA'}
                </AvatarFallback>
              </Avatar>

              {/* Online indicator */}
              {hero.availableBadge && (
                <div className="absolute bottom-4 right-4 z-20 flex items-center gap-2 bg-background/90 backdrop-blur-sm rounded-full px-3 py-1.5 shadow-lg border border-border/50">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-medium text-muted-foreground">{hero.availableLabel}</span>
                </div>
              )}
            </div>

            {/* Info pill */}
            {(hero.studyDegree || hero.studyInstitution) && (
              <div className="mt-6 text-center">
                <div className="inline-block bg-card/80 backdrop-blur-md rounded-2xl px-5 py-3 border border-border/50">
                  {hero.studyLabel && (
                    <p className="text-xs text-muted-foreground mb-0.5">{hero.studyLabel}</p>
                  )}
                  {hero.studyDegree && (
                    <p className="text-sm font-semibold text-foreground">{hero.studyDegree}</p>
                  )}
                  {hero.studyInstitution && (
                    <p className="text-xs text-primary font-medium">{hero.studyInstitution}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
