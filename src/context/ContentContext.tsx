import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { projects } from '@/data/projectsData'
import { skills } from '@/data/skillsData'
import { certifications } from '@/data/certificationsData'
import { education } from '@/data/educationData'
import type { Project } from '@/data/projectsData'
import type { Skill } from '@/data/skillsData'
import type { Certification } from '@/data/certificationsData'
import type { Education } from '@/data/educationData'
import { apiUrl, getApiCredentialsMode, hasApiEndpoint } from '@/lib/apiBase'
import { getAdminMutationHeaders, isAdminAuthed } from '@/lib/adminAuth'
import { isSafeMediaOrLinkUrl } from '@/lib/utils'

export interface ContactInfo {
  email: string
  phone: string
  linkedin: string
  github: string
  location: string
}

export interface Profile {
  name: string
  title: string
  photo: string
}

export interface HeroContent {
  availabilityText: string
  availableBadge: boolean
  availableLabel: string
  rolePrefix: string
  typewriterRoles: string[]
  tagline: string
  bio: string
  studyLabel: string
  studyDegree: string
  studyInstitution: string
  primaryCtaLabel: string
  secondaryCtaLabel: string
  tertiaryCtaLabel: string
}

export interface AboutStat {
  id: string
  value: number
  suffix: string
  label: string
  sublabel: string
}

export type AboutIconKey = 'book' | 'map' | 'calendar' | 'award' | 'target' | 'users' | 'code' | 'briefcase'

export interface AboutInfoCard {
  id: string
  icon: AboutIconKey
  label: string
  value: string
  sub: string
}

export interface ApproachPoint {
  id: string
  icon: AboutIconKey
  title: string
  description: string
}

export interface AboutContent {
  subtitle: string
  stats: AboutStat[]
  infoCards: AboutInfoCard[]
  summaryTitle: string
  summaryParagraphs: string[]
  interestsTitle: string
  interests: string[]
  approachTitle: string
  approachPoints: ApproachPoint[]
  currentFocusTitle: string
  currentFocusText: string
  closingStatement: string
}

export type SectionKey =
  | 'about'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'education'
  | 'resume'
  | 'contact'

export interface SectionsConfig {
  visibility: Record<SectionKey, boolean>
  skillsSubtitle: string
  skillsJourneyTitle: string
  skillsJourneyParagraphs: string[]
  projectsSubtitle: string
  certificationsSubtitle: string
  showCertMeta: boolean
  educationSubtitle: string
  resumeSubtitle: string
  resumeMeta: string
  contactSubtitle: string
  contactResponseTitle: string
  contactResponseText: string
  formspreeId: string
}

export interface SiteConfig {
  brandMark: string
  brandName: string
  pageTitle: string
  navCtaLabel: string
  enableAurora: boolean
  footerBio: string
  footerCredit: string
}

export interface PortfolioContent {
  projects: Project[]
  skills: Skill[]
  certifications: Certification[]
  education: Education[]
  contact: ContactInfo
  profile: Profile
  hero: HeroContent
  about: AboutContent
  sections: SectionsConfig
  site: SiteConfig
  /** base64 data URL of a custom resume PDF; when set it replaces the built-in /files/Yash_Apar_Resume.pdf */
  resumeFile?: string
}

const STORAGE_KEY = 'portfolio-content-v1'

export const defaultContent: PortfolioContent = {
  projects,
  skills,
  certifications,
  education,
  contact: {
    email: 'yash.apar@aecc.ac.in',
    phone: '+91 83081 92748',
    linkedin: 'linkedin.com/in/yashapar',
    github: 'github.com/rajkumar70',
    location: 'Chikhli, Maharashtra, India',
  },
  profile: {
    name: 'Yash Apar',
    title: 'Information Technology Engineering Student',
    photo: '/images/profile.webp',
  },
  hero: {
    availabilityText: 'Available for internships and software projects',
    availableBadge: true,
    availableLabel: 'Available',
    rolePrefix: 'I am a',
    typewriterRoles: [
      'Software Developer',
      'Full-Stack Web Developer',
      'B.E. IT Student',
      'Python & React Developer',
    ],
    tagline: 'I write web apps in React and TypeScript backed by Python APIs and SQL databases.',
    bio: 'Third-year B.E. Information Technology student at ACET, Chikhli. Trained in ITI COPA and experienced managing campus computer lab systems.',
    studyLabel: 'Currently studying',
    studyDegree: 'B.E. Information Technology',
    studyInstitution: 'ACET, Chikhli · 3rd Year',
    primaryCtaLabel: 'View Projects',
    secondaryCtaLabel: 'Download Resume',
    tertiaryCtaLabel: 'Contact Me',
  },
  about: {
    subtitle:
      'Where I trained in Chikhli and Buldhana, and what I build across web apps and campus labs.',
    stats: [
      { id: 'stat-exp', value: 3, suffix: '+', label: 'Years in Tech', sublabel: 'Lab work and coursework' },
      { id: 'stat-proj', value: 3, suffix: '+', label: 'Built Projects', sublabel: 'Django, React, Flask' },
      { id: 'stat-cert', value: 9, suffix: '', label: 'Credentials', sublabel: 'Verified online courses' },
      { id: 'stat-dom', value: 6, suffix: '', label: 'Tech Areas', sublabel: 'Web, APIs & analytics' },
    ],
    infoCards: [
      {
        id: 'info-status',
        icon: 'book',
        label: 'Current Status',
        value: 'Third Year B.E. IT Student',
        sub: 'Anuradha College of Engineering & Technology',
      },
      {
        id: 'info-loc',
        icon: 'map',
        label: 'Location',
        value: 'Chikhli, Maharashtra',
        sub: 'India',
      },
      {
        id: 'info-edu',
        icon: 'calendar',
        label: 'Education',
        value: '2024-2028',
        sub: 'Expected Graduation: 2028',
      },
      {
        id: 'info-spec',
        icon: 'award',
        label: 'Specialization',
        value: 'Information Technology',
        sub: 'Web apps and databases',
      },
    ],
    summaryTitle: 'Background & Experience',
    summaryParagraphs: [
      'I am studying Information Technology Engineering at Anuradha College of Engineering and Technology in Chikhli. Earlier, I completed vocational training in Computer Operator and Programming Assistant (COPA) at Government ITI in Buldhana and worked as a Computer Lab Assistant.',
      'I spend most of my coding time with Python, Django, React, TypeScript, and Node.js. On the database side, I use SQLite, MySQL, and MongoDB alongside Power BI for reporting.',
      'Outside lectures, I keep campus computer labs running and build web software for institutional projects.',
    ],
    interestsTitle: 'Core Focus Areas',
    interests: [
      'Python & Django Backend',
      'React & TypeScript UI',
      'SQL & MongoDB Databases',
      'Power BI Reporting',
      'REST & LLM APIs',
      'Linux & Lab Operations',
    ],
    approachTitle: 'How I Work',
    approachPoints: [
      {
        id: 'app-build',
        icon: 'target',
        title: 'Learn by Shipping',
        description: 'Building attendance trackers and college portals exposes edge cases that textbook exercises skip.',
      },
      {
        id: 'app-collab',
        icon: 'users',
        title: 'Direct Collaboration',
        description: 'Working with faculty and classmates requires plain explanations and predictable handoffs.',
      },
      {
        id: 'app-quality',
        icon: 'award',
        title: 'Readable Code',
        description: 'Strict TypeScript types and straightforward schemas keep pages dependable on phones and laptops.',
      },
    ],
    currentFocusTitle: 'Right Now',
    currentFocusText:
      'Writing React and TypeScript interfaces backed by Python and Express APIs while finishing third-year B.E. coursework.',
    closingStatement:
      'Available for software engineering internships and collaborative web development.',
  },
  sections: {
    visibility: {
      about: true,
      skills: true,
      projects: true,
      certifications: true,
      education: true,
      resume: true,
      contact: true,
    },
    skillsSubtitle:
      'Languages, frameworks, databases, and tools used across coursework and projects.',
    skillsJourneyTitle: 'How These Tools Fit Together',
    skillsJourneyParagraphs: [
      'Everything listed above comes from coursework, campus portals, API integrations, or ITI COPA lab work.',
      'Current practice centers on TypeScript frontend architecture and Python REST APIs.',
    ],
    projectsSubtitle:
      'Web applications and Python API projects built for college systems and independent practice.',
    certificationsSubtitle:
      'Completed courses and verified badges across software development, databases, cybersecurity, cloud, and analytics.',
    showCertMeta: false,
    educationSubtitle:
      'Engineering degree and ITI vocational certification in Information Technology and computer operations.',
    resumeSubtitle:
      'Summary of education, technical stack, projects, and verified credentials.',
    resumeMeta: 'PDF · Updated December 2026',
    contactSubtitle:
      'Send a note about internships, web projects, or technical roles.',
    contactResponseTitle: 'Response Time',
    contactResponseText:
      'I reply to most emails within a day. Call or message on LinkedIn if it is time-sensitive.',
    formspreeId: 'mkjrrbka',
  },
  site: {
    brandMark: 'YA',
    brandName: 'YASH APAR',
    pageTitle: 'Yash Apar | IT Engineering Student & Software Developer',
    navCtaLabel: 'Get in Touch',
    enableAurora: true,
    footerBio:
      'IT Engineering student in Chikhli writing web apps, Python services, and campus lab software.',
    footerCredit: 'Chikhli, Maharashtra · Portfolio',
  },
}

function mergeContent(base: PortfolioContent, incoming: Partial<PortfolioContent>): PortfolioContent {
  return {
    ...defaultContent,
    ...base,
    ...incoming,
    projects: Array.isArray(incoming.projects) ? incoming.projects : base.projects,
    skills: Array.isArray(incoming.skills) ? incoming.skills : base.skills,
    certifications: Array.isArray(incoming.certifications) ? incoming.certifications : base.certifications,
    education: Array.isArray(incoming.education) ? incoming.education : base.education,
    contact: { ...defaultContent.contact, ...(base.contact || {}), ...(incoming.contact || {}) },
    profile: { ...defaultContent.profile, ...(base.profile || {}), ...(incoming.profile || {}) },
    hero: {
      ...defaultContent.hero,
      ...(base.hero || {}),
      ...(incoming.hero || {}),
      typewriterRoles: Array.isArray(incoming.hero?.typewriterRoles)
        ? incoming.hero.typewriterRoles
        : base.hero?.typewriterRoles ?? defaultContent.hero.typewriterRoles,
    },
    about: {
      ...defaultContent.about,
      ...(base.about || {}),
      ...(incoming.about || {}),
      stats: Array.isArray(incoming.about?.stats)
        ? incoming.about.stats
        : base.about?.stats ?? defaultContent.about.stats,
      infoCards: Array.isArray(incoming.about?.infoCards)
        ? incoming.about.infoCards
        : base.about?.infoCards ?? defaultContent.about.infoCards,
      summaryParagraphs: Array.isArray(incoming.about?.summaryParagraphs)
        ? incoming.about.summaryParagraphs
        : base.about?.summaryParagraphs ?? defaultContent.about.summaryParagraphs,
      interests: Array.isArray(incoming.about?.interests)
        ? incoming.about.interests
        : base.about?.interests ?? defaultContent.about.interests,
      approachPoints: Array.isArray(incoming.about?.approachPoints)
        ? incoming.about.approachPoints
        : base.about?.approachPoints ?? defaultContent.about.approachPoints,
    },
    sections: {
      ...defaultContent.sections,
      ...(base.sections || {}),
      ...(incoming.sections || {}),
      visibility: {
        ...defaultContent.sections.visibility,
        ...(base.sections?.visibility || {}),
        ...(incoming.sections?.visibility || {}),
      },
      skillsJourneyParagraphs: Array.isArray(incoming.sections?.skillsJourneyParagraphs)
        ? incoming.sections.skillsJourneyParagraphs
        : base.sections?.skillsJourneyParagraphs ?? defaultContent.sections.skillsJourneyParagraphs,
    },
    site: { ...defaultContent.site, ...(base.site || {}), ...(incoming.site || {}) },
  }
}

export type Collection = 'projects' | 'skills' | 'certifications' | 'education'

export type SyncStatus = { state: 'idle' | 'saving' | 'ok' | 'error'; message: string }

export interface ContentActions {
  updateItem: <K extends Collection>(coll: K, id: string, patch: Partial<PortfolioContent[K][number]>) => void
  addItem: <K extends Collection>(coll: K, item: PortfolioContent[K][number]) => void
  removeItem: <K extends Collection>(coll: K, id: string) => void
  reorderItem: <K extends Collection>(coll: K, id: string, direction: 'up' | 'down') => void
  restoreCollection: <K extends Collection>(coll: K, items: PortfolioContent[K]) => void
  updateContact: (patch: Partial<ContactInfo>) => void
  updateProfile: (patch: Partial<Profile>) => void
  updateHero: (patch: Partial<HeroContent>) => void
  updateAbout: (patch: Partial<AboutContent>) => void
  updateSections: (patch: Partial<SectionsConfig>) => void
  updateSite: (patch: Partial<SiteConfig>) => void
  /** set a custom resume PDF (data URL) or pass undefined to fall back to the built-in one */
  updateResume: (resumeFile?: string) => void
  syncNow: () => Promise<boolean>
  resetAll: () => Promise<{ ok: boolean; reauthRequired?: boolean; error?: string }>
  exportData: () => void
  importData: (json: string) => boolean
  /** live save/sync result — surfaced in the admin panel */
  syncStatus: SyncStatus
}

type ContentContextValue = PortfolioContent & ContentActions

const ContentContext = createContext<ContentContextValue | null>(null)

function loadInitial(): PortfolioContent {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultContent
    const parsed = JSON.parse(raw)
    return mergeContent(defaultContent, parsed)
  } catch {
    return defaultContent
  }
}

export function ContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<PortfolioContent>(loadInitial)
  const [authTick, setAuthTick] = useState(0)
  const lastPushed = useRef('')
  const skipNextPush = useRef(false)
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    isAdminAuthed()
      ? { state: 'ok', message: 'Connected & ready' }
      : { state: 'idle', message: 'Not signed in as admin' }
  )

  const pushToServer = useCallback(
    async (payloadJson: string): Promise<boolean> => {
      setSyncStatus({ state: 'saving', message: 'Saving to server…' })
      try {
        const headers = getAdminMutationHeaders({ 'Content-Type': 'application/json' })
        const res = await fetch(apiUrl('/api/content'), {
          method: 'PUT',
          headers,
          credentials: getApiCredentialsMode(),
          body: payloadJson,
        })
        if (res.ok) {
          lastPushed.current = payloadJson
          setSyncStatus({ state: 'ok', message: 'Saved to server' })
          return true
        }
        const errBody = (await res.json().catch(() => ({}))) as { error?: string }
        setSyncStatus({ state: 'error', message: errBody.error || `Server rejected save (${res.status})` })
        return false
      } catch {
        setSyncStatus({ state: 'error', message: 'Server unreachable. Saved locally only.' })
        return false
      }
    },
    []
  )

  // Listen for admin login/logout events in the same window
  useEffect(() => {
    const onAuth = () => {
      setAuthTick((n) => n + 1)
      if (!isAdminAuthed()) {
        setSyncStatus({ state: 'idle', message: 'Not signed in as admin' })
      } else {
        setSyncStatus({ state: 'ok', message: 'Connected & synced' })
      }
    }
    window.addEventListener('portfolio-auth-changed', onAuth)
    return () => window.removeEventListener('portfolio-auth-changed', onAuth)
  }, [])

  // Keep document.title synchronized with site.pageTitle
  useEffect(() => {
    if (content.site?.pageTitle) {
      document.title = content.site.pageTitle
    }
  }, [content.site?.pageTitle])

  // pull: server copy (published by admin) overrides local defaults
  useEffect(() => {
    if (!hasApiEndpoint()) return
    let cancelled = false
    fetch(apiUrl('/api/content'))
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then(({ content: remote }) => {
        if (cancelled || !remote) return
        setContent((c) => {
          const merged = mergeContent(c, remote)
          lastPushed.current = JSON.stringify(merged)
          return merged
        })
        if (isAdminAuthed()) {
          setSyncStatus({ state: 'ok', message: 'Synced with server' })
        }
      })
      .catch(() => {
        // server not deployed / offline — fall back to local data
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(content))
    } catch {
      // storage full/unavailable — keep working in-memory
    }
    if (!isAdminAuthed()) {
      setSyncStatus({ state: 'idle', message: 'Not signed in as admin' })
      return
    }
    if (skipNextPush.current) {
      skipNextPush.current = false
      lastPushed.current = JSON.stringify(content)
      setSyncStatus({ state: 'ok', message: 'Content reset to defaults' })
      return
    }
    const json = JSON.stringify(content)
    if (json === lastPushed.current) {
      setSyncStatus((prev) =>
        prev.state === 'idle' ? { state: 'ok', message: 'Synced & up to date' } : prev
      )
      return
    }
    const t = setTimeout(() => {
      void pushToServer(json)
    }, 500)
    return () => clearTimeout(t)
  }, [content, authTick, pushToServer])

  // live sync: edits made in another tab/window apply here without reload
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue)
          setContent(mergeContent(defaultContent, parsed))
        } catch {
          // malformed value — ignore
        }
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const actions: ContentActions = {
    updateItem: (coll, id, patch) => {
      setContent((c) => ({
        ...c,
        [coll]: c[coll].map((item) =>
          (item as { id: string }).id === id ? { ...item, ...patch } : item
        ),
      }))
    },
    addItem: (coll, item) => {
      setContent((c) => ({ ...c, [coll]: [...c[coll], item] }))
    },
    removeItem: (coll, id) => {
      setContent((c) => ({
        ...c,
        [coll]: c[coll].filter((item) => (item as { id: string }).id !== id),
      }))
    },
    reorderItem: (coll, id, direction) => {
      setContent((c) => {
        const list = [...c[coll]]
        const idx = list.findIndex((item) => (item as { id: string }).id === id)
        if (idx === -1) return c
        const target = direction === 'up' ? idx - 1 : idx + 1
        if (target < 0 || target >= list.length) return c
        ;[list[idx], list[target]] = [list[target], list[idx]]
        return { ...c, [coll]: list }
      })
    },
    restoreCollection: (coll, items) => {
      setContent((c) => ({ ...c, [coll]: items }))
    },
    updateContact: (patch) => {
      setContent((c) => ({ ...c, contact: { ...c.contact, ...patch } }))
    },
    updateProfile: (patch) => {
      setContent((c) => ({ ...c, profile: { ...c.profile, ...patch } }))
    },
    updateHero: (patch) => {
      setContent((c) => ({ ...c, hero: { ...c.hero, ...patch } }))
    },
    updateAbout: (patch) => {
      setContent((c) => ({ ...c, about: { ...c.about, ...patch } }))
    },
    updateSections: (patch) => {
      setContent((c) => ({
        ...c,
        sections: {
          ...c.sections,
          ...patch,
          visibility: {
            ...c.sections.visibility,
            ...(patch.visibility || {}),
          },
        },
      }))
    },
    updateSite: (patch) => {
      setContent((c) => ({ ...c, site: { ...c.site, ...patch } }))
    },
    updateResume: (resumeFile) => {
      setContent((c) => ({ ...c, resumeFile }))
    },
    syncNow: async () => {
      if (!isAdminAuthed()) return false
      return pushToServer(JSON.stringify(content))
    },
    resetAll: async () => {
      if (isAdminAuthed()) {
        try {
          const res = await fetch(apiUrl('/api/content'), {
            method: 'DELETE',
            headers: getAdminMutationHeaders(),
            credentials: getApiCredentialsMode(),
          })
          if (!res.ok) {
            const payload = (await res.json().catch(() => ({}))) as {
              error?: string
              reauthRequired?: boolean
            }
            const errMsg = payload.error || `Reset failed (${res.status})`
            setSyncStatus({ state: 'error', message: errMsg })
            return {
              ok: false,
              reauthRequired: res.status === 428 || Boolean(payload.reauthRequired),
              error: errMsg,
            }
          }
          localStorage.removeItem(STORAGE_KEY)
          skipNextPush.current = true
          setContent(defaultContent)
          setSyncStatus({ state: 'ok', message: 'Content reset to defaults' })
          return { ok: true }
        } catch {
          setSyncStatus({ state: 'error', message: 'Reset failed. Server unreachable.' })
          return { ok: false, error: 'Server unreachable.' }
        }
      }
      localStorage.removeItem(STORAGE_KEY)
      skipNextPush.current = true
      setContent(defaultContent)
      setSyncStatus({ state: 'idle', message: 'Content reset to defaults (local only)' })
      return { ok: true }
    },
    exportData: () => {
      const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'portfolio-content.json'
      a.click()
      URL.revokeObjectURL(url)
    },
    importData: (json) => {
      try {
        if (json.length > 4_718_592) return false
        const parsed = JSON.parse(json)
        if (
          !parsed ||
          typeof parsed !== 'object' ||
          !Array.isArray(parsed.projects) ||
          !Array.isArray(parsed.skills) ||
          !Array.isArray(parsed.certifications) ||
          !Array.isArray(parsed.education)
        ) {
          return false
        }
        const safeResume = !parsed.resumeFile || isSafeMediaOrLinkUrl(String(parsed.resumeFile))
        if (!safeResume) return false
        const safePhoto = !parsed.profile?.photo || isSafeMediaOrLinkUrl(String(parsed.profile.photo))
        if (!safePhoto) return false
        setContent(mergeContent(defaultContent, parsed))
        return true
      } catch {
        return false
      }
    },
    syncStatus,
  }

  return (
    <ContentContext.Provider value={{ ...content, ...actions }}>
      {children}
    </ContentContext.Provider>
  )
}

export function useContent(): ContentContextValue {
  const ctx = useContext(ContentContext)
  if (!ctx) throw new Error('useContent must be used within ContentProvider')
  return ctx
}
