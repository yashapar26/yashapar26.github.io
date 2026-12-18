import { useMemo } from 'react'
import { ArrowUp, Github, Linkedin, Mail } from 'lucide-react'
import { useContent, type SectionKey } from '@/context/ContentContext'

const allNavLinks: { label: string; href: string; sectionKey?: SectionKey }[] = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about', sectionKey: 'about' },
  { label: 'Skills', href: '#skills', sectionKey: 'skills' },
  { label: 'Projects', href: '#projects', sectionKey: 'projects' },
  { label: 'Certifications', href: '#certifications', sectionKey: 'certifications' },
  { label: 'Education', href: '#education', sectionKey: 'education' },
  { label: 'Resume', href: '#resume', sectionKey: 'resume' },
  { label: 'Contact', href: '#contact', sectionKey: 'contact' },
]

export function Footer() {
  const { contact, profile, site, sections } = useContent()
  const currentYear = new Date().getFullYear()

  const navLinks = useMemo(
    () =>
      allNavLinks.filter(
        (item) => !item.sectionKey || sections.visibility[item.sectionKey]
      ),
    [sections.visibility]
  )

  const socialUrl = (val: string) => (val.startsWith('http') ? val : `https://${val}`)

  const socialLinks = [
    {
      icon: Github,
      href: socialUrl(contact.github),
      label: 'GitHub',
    },
    {
      icon: Linkedin,
      href: socialUrl(contact.linkedin),
      label: 'LinkedIn',
    },
    {
      icon: Mail,
      href: `mailto:${contact.email}`,
      label: 'Email',
    },
  ]

  const scrollTo = (href: string) => {
    document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <footer className="relative z-10 border-t border-border/50 bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">

        <div className="grid md:grid-cols-3 gap-10 mb-10">

          {/* Brand */}
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent shadow-md shadow-primary/20">
                <span className="text-white font-bold text-sm">{site.brandMark}</span>
              </div>
              <span className="text-lg font-bold tracking-tight text-foreground">
                {site.brandName}
              </span>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed mb-4 max-w-xs">
              {site.footerBio}
            </p>
            <div className="flex items-center gap-3">
              {socialLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target={link.href.startsWith('http') ? '_blank' : undefined}
                  rel={link.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                  aria-label={link.label}
                  className="h-9 w-9 flex items-center justify-center rounded-lg border border-border hover:border-primary/50 hover:bg-primary/10 hover:text-primary text-muted-foreground transition-[border-color,background-color,color] duration-200"
                >
                  <link.icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Navigation */}
          <div>
            <p className="font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-4">
              Navigation
            </p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <button
                    onClick={() => scrollTo(link.href)}
                    className="text-sm text-muted-foreground hover:text-primary transition-colors"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div>
            <p className="font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-4">
              Contact
            </p>
            <ul className="space-y-3">
              <li>
                <a
                  href={`mailto:${contact.email}`}
                  className="text-sm text-muted-foreground hover:text-primary transition-colors flex items-center gap-2 group"
                >
                  <Mail className="h-3.5 w-3.5 group-hover:scale-110 transition-transform" />
                  {contact.email}
                </a>
              </li>
              <li>
                <a
                  href={socialUrl(contact.linkedin)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-muted-foreground hover:text-primary transition-colors flex items-center gap-2 group"
                >
                  <Linkedin className="h-3.5 w-3.5 group-hover:scale-110 transition-transform" />
                  {contact.linkedin}
                </a>
              </li>
              <li>
                <a
                  href={socialUrl(contact.github)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-muted-foreground hover:text-primary transition-colors flex items-center gap-2 group"
                >
                  <Github className="h-3.5 w-3.5 group-hover:scale-110 transition-transform" />
                  {contact.github}
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-border/50 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            &copy; {currentYear}{' '}
            <span className="font-medium text-foreground">{profile.name}</span>.
            All rights reserved.
          </p>
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span>{site.footerCredit}</span>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1 hover:text-primary transition-colors"
              aria-label="Back to top"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              <span>Top</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
