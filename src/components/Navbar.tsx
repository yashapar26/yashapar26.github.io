import { useState, useEffect, useMemo, useRef } from 'react'
import { Menu, X, Sun, Moon } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { Button } from './ui/Button'
import { useTheme } from './ThemeProvider'
import { useContent, type SectionKey } from '@/context/ContentContext'
import { cn } from '@/lib/utils'

const allNavItems: { label: string; href: string; sectionKey?: SectionKey }[] = [
  { label: 'Home', href: '#home' },
  { label: 'About', href: '#about', sectionKey: 'about' },
  { label: 'Skills', href: '#skills', sectionKey: 'skills' },
  { label: 'Projects', href: '#projects', sectionKey: 'projects' },
  { label: 'Certifications', href: '#certifications', sectionKey: 'certifications' },
  { label: 'Education', href: '#education', sectionKey: 'education' },
  { label: 'Resume', href: '#resume', sectionKey: 'resume' },
  { label: 'Contact', href: '#contact', sectionKey: 'contact' },
]

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const [activeSection, setActiveSection] = useState('home')
  const [scrolled, setScrolled] = useState(false)
  const { setTheme, effectiveTheme } = useTheme()
  const { site, sections } = useContent()
  const progressRef = useRef<HTMLDivElement>(null)

  const isDark = effectiveTheme === 'dark'

  const navItems = useMemo(
    () =>
      allNavItems.filter(
        (item) => !item.sectionKey || sections.visibility[item.sectionKey]
      ),
    [sections.visibility]
  )

  useEffect(() => {
    let rafId = 0

    const updateActiveSection = () => {
      rafId = 0
      // Read all layout metrics before mutating styles to avoid forced reflow
      const scrollY = window.scrollY
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight
      const sectionIds = navItems.map((item) => item.href.substring(1))
      const scrollPosition = scrollY + 120
      const tops = sectionIds.map((section) => {
        const element = document.getElementById(section)
        return element ? element.getBoundingClientRect().top + scrollY : Infinity
      })

      if (progressRef.current) {
        const progress = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0
        progressRef.current.style.transform = `scaleX(${progress})`
      }

      setScrolled(scrollY > 20)

      let currentSection = 'home'
      for (let i = 0; i < sectionIds.length; i++) {
        if (scrollPosition >= tops[i]) {
          currentSection = sectionIds[i]
        }
      }
      setActiveSection(currentSection)
    }

    const onScroll = () => {
      if (rafId) return
      rafId = window.requestAnimationFrame(updateActiveSection)
    }

    rafId = window.requestAnimationFrame(updateActiveSection)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
    }
  }, [navItems])

  const handleThemeToggle = () => {
    setTheme(isDark ? 'light' : 'dark')
  }

  const scrollTo = (href: string) => {
    const el = document.querySelector(href)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    setIsOpen(false)
  }

  return (
    <nav
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-[background-color,border-color,box-shadow] duration-300',
        scrolled
          ? 'bg-background/95 backdrop-blur-xl border-b border-border/50 shadow-lg shadow-black/5'
          : 'bg-transparent'
      )}
      aria-label="Main navigation"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <button
            type="button"
            onClick={() => scrollTo('#home')}
            className="flex items-center gap-2.5 group"
          >
            <div
              aria-hidden="true"
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-accent shadow-md shadow-primary/30 group-hover:shadow-primary/50 transition-shadow"
            >
              <span className="text-white font-bold text-sm">{site.brandMark}</span>
            </div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              {site.brandName}
            </span>
            <span className="sr-only"> (back to top)</span>
          </button>

          {/* Desktop Nav */}
          <div className="hidden lg:flex items-center gap-1">
            {navItems.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault()
                  scrollTo(item.href)
                }}
                className={cn(
                  'relative px-3 py-2 text-sm font-medium rounded-lg transition-colors duration-200',
                  activeSection === item.href.substring(1)
                    ? 'text-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                )}
                aria-current={activeSection === item.href.substring(1) ? 'location' : undefined}
              >
                {item.label}
                <span
                  className={cn(
                    'absolute bottom-0 left-1/2 -translate-x-1/2 h-0.5 w-4 bg-gradient-to-r from-primary to-accent rounded-full transition-[transform,opacity] duration-200',
                    activeSection === item.href.substring(1) ? 'scale-x-100 opacity-100' : 'scale-x-0 opacity-0'
                  )}
                />
              </a>
            ))}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleThemeToggle}
              className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              id="theme-toggle"
            >
              {isDark ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </button>

            {sections.visibility.contact && (
              <Button
                variant="default"
                size="sm"
                className="hidden lg:inline-flex"
                onClick={() => scrollTo('#contact')}
                id="nav-contact-btn"
              >
                {site.navCtaLabel}
              </Button>
            )}

            <button
              className="lg:hidden p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
              onClick={() => setIsOpen(!isOpen)}
              aria-label="Toggle mobile menu"
              aria-expanded={isOpen}
              id="mobile-menu-toggle"
            >
              {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            className="lg:hidden border-t border-border/50 bg-background/98 backdrop-blur-xl"
          >
            <div className="px-4 py-4 space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.href}
                  onClick={() => scrollTo(item.href)}
                  className={cn(
                    'w-full text-left px-4 py-3 rounded-xl transition-colors text-sm font-medium',
                    activeSection === item.href.substring(1)
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  {item.label}
                </button>
              ))}
              {sections.visibility.contact && (
                <div className="pt-2">
                  <Button
                    variant="default"
                    size="sm"
                    className="w-full"
                    onClick={() => scrollTo('#contact')}
                  >
                    {site.navCtaLabel}
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div
        ref={progressRef}
        style={{ transform: 'scaleX(0)', transformOrigin: 'left' }}
        className="h-[2px] w-full bg-gradient-to-r from-primary via-highlight to-accent opacity-80 transition-transform duration-75"
        aria-hidden="true"
      />
    </nav>
  )
}
