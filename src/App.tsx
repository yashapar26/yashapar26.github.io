import { Suspense, lazy, useEffect, useState } from 'react'
import { MotionConfig } from 'framer-motion'
import { Navbar } from './components/Navbar'
import { Hero } from './components/Hero'
import { BackgroundAurora } from './components/BackgroundAurora'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ContentProvider, useContent } from './context/ContentContext'
import { useTheme } from './components/ThemeProvider'
import { checkServerAuth, isAdminAuthed } from './lib/adminAuth'

const About = lazy(() => import('./components/About').then((m) => ({ default: m.About })))
const Skills = lazy(() => import('./components/Skills').then((m) => ({ default: m.Skills })))
const Projects = lazy(() => import('./components/Projects').then((m) => ({ default: m.Projects })))
const Certifications = lazy(() => import('./components/Certifications').then((m) => ({ default: m.Certifications })))
const Education = lazy(() => import('./components/Education').then((m) => ({ default: m.Education })))
const Resume = lazy(() => import('./components/Resume').then((m) => ({ default: m.Resume })))
const Contact = lazy(() => import('./components/Contact').then((m) => ({ default: m.Contact })))
const Footer = lazy(() => import('./components/Footer').then((m) => ({ default: m.Footer })))
const Login = lazy(() => import('./components/admin/Login').then((m) => ({ default: m.Login })))
const AdminDashboard = lazy(() => import('./components/admin/AdminDashboard'))

function AppShell() {
  const [admin, setAdmin] = useState(() => window.location.hash === '#admin')
  const [authed, setAuthed] = useState(isAdminAuthed)
  const { sections, site } = useContent()

  useEffect(() => {
    if (admin) {
      void checkServerAuth()
      return
    }
    // Prefetch below-the-fold sections during browser idle time for zero-jank scrolling & anchor jumps
    const prefetchSections = () => {
      void Promise.allSettled([
        import('./components/About'),
        import('./components/Skills'),
        import('./components/Projects'),
        import('./components/Certifications'),
        import('./components/Education'),
        import('./components/Resume'),
        import('./components/Contact'),
        import('./components/Footer'),
      ])
    }
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(prefetchSections, { timeout: 1200 })
      return () => w.cancelIdleCallback?.(id)
    }
    const timer = window.setTimeout(prefetchSections, 250)
    return () => window.clearTimeout(timer)
  }, [admin])

  useEffect(() => {
    const onHash = () => {
      const nextAdmin = window.location.hash === '#admin'
      setAdmin(nextAdmin)
      setAuthed(isAdminAuthed())
      if (nextAdmin) void checkServerAuth()
    }
    const onAuth = () => setAuthed(isAdminAuthed())
    window.addEventListener('hashchange', onHash)
    window.addEventListener('portfolio-auth-changed', onAuth)
    return () => {
      window.removeEventListener('hashchange', onHash)
      window.removeEventListener('portfolio-auth-changed', onAuth)
    }
  }, [])

  if (admin) {
    return (
      <div className="relative min-h-screen bg-background text-foreground">
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
              Loading Studio...
            </div>
          }
        >
          {authed ? (
            <AdminDashboard />
          ) : (
            <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
              {site.enableAurora && <BackgroundAurora />}
              <div className="relative z-10 w-full max-w-md px-4">
                <Login onLogin={() => setAuthed(true)} />
              </div>
            </div>
          )}
        </Suspense>
      </div>
    )
  }

  return (
    <div className="relative min-h-screen bg-background text-foreground overflow-x-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-primary focus:text-primary-foreground focus:text-sm focus:font-semibold focus:shadow-lg"
      >
        Skip to main content
      </a>
      {site.enableAurora && <BackgroundAurora />}
      <Navbar />
      <main id="main-content" className="relative z-10">
        <Hero />
        <Suspense fallback={null}>
          {sections.visibility.about && <About />}
          {sections.visibility.skills && <Skills />}
          {sections.visibility.projects && <Projects />}
          {sections.visibility.certifications && <Certifications />}
          {sections.visibility.education && <Education />}
          {sections.visibility.resume && <Resume />}
          {sections.visibility.contact && <Contact />}
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </div>
  )
}

export default function App() {
  const { publishedTheme } = useTheme()
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion={publishedTheme.appearance.animationIntensity === 'none' ? 'always' : 'user'}>
        <ContentProvider>
          <AppShell />
        </ContentProvider>
      </MotionConfig>
    </ErrorBoundary>
  )
}
