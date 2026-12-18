import { useEffect, useRef, useState } from 'react'
import {
  AlertTriangle, Download, FileText, Plus, RefreshCw, RotateCcw, Save, Sparkles,
  Trash2, Upload, Wrench,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card'
import { Switch } from '@/components/ui/Switch'
import {
  useContent, type AboutContent, type AboutIconKey, type ContactInfo,
  type HeroContent, type Profile, type SectionKey, type SiteConfig,
} from '@/context/ContentContext'
import { isMfaServerEnabled, reauthenticateAdmin } from '@/lib/adminAuth'
import { cn, generateId, verifyUploadedFileSignature } from '@/lib/utils'
import { cardSurfaceCls, inputCls, labelCls, SectionHeader, TagListEditor } from './AdminUi'

type NotifyFn = (message: string, undo?: () => void) => void

/* ---------- Hero ---------- */

export function HeroTab({ notify }: { notify: NotifyFn }) {
  const c = useContent()
  const [form, setForm] = useState<HeroContent>(c.hero)

  useEffect(() => {
    setForm(c.hero)
  }, [c.hero])

  const save = () => {
    c.updateHero(form)
    notify('Hero section updated')
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Hero & Banner"
        description="Control your first-impression headline, typewriter cycling roles, CTAs, and study badge."
        extra={
          <Button size="sm" className="h-9 px-4" onClick={save}>
            <Save className="h-4 w-4 mr-1.5" /> Save Hero
          </Button>
        }
      />

      <Card className={cardSurfaceCls}>
        <CardContent className="p-5 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Top Status Pill Text</label>
              <input
                className={inputCls}
                value={form.availabilityText}
                onChange={(e) => setForm({ ...form, availabilityText: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Role Prefix (before typewriter)</label>
              <input
                className={inputCls}
                value={form.rolePrefix}
                onChange={(e) => setForm({ ...form, rolePrefix: e.target.value })}
              />
            </div>
          </div>

          <TagListEditor
            label="Typewriter Cycling Roles"
            values={form.typewriterRoles}
            onChange={(next) => setForm({ ...form, typewriterRoles: next })}
            placeholder="e.g. Full-Stack Engineer"
          />

          <div>
            <label className={labelCls}>Tagline</label>
            <input
              className={inputCls}
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            />
          </div>

          <div>
            <label className={labelCls}>Intro Bio</label>
            <textarea
              className={cn(inputCls, 'min-h-20')}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
            />
          </div>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card className={cardSurfaceCls}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Avatar Badge &amp; Study Pill</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between py-1">
              <span className="text-sm font-medium">Show Available Indicator on Photo</span>
              <Switch
                checked={form.availableBadge}
                onCheckedChange={(v) => setForm({ ...form, availableBadge: v })}
              />
            </div>
            <div>
              <label className={labelCls}>Indicator Label</label>
              <input
                className={inputCls}
                value={form.availableLabel}
                onChange={(e) => setForm({ ...form, availableLabel: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Study Pill Eyebrow</label>
              <input
                className={inputCls}
                value={form.studyLabel}
                onChange={(e) => setForm({ ...form, studyLabel: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Study Degree</label>
              <input
                className={inputCls}
                value={form.studyDegree}
                onChange={(e) => setForm({ ...form, studyDegree: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Study Institution</label>
              <input
                className={inputCls}
                value={form.studyInstitution}
                onChange={(e) => setForm({ ...form, studyInstitution: e.target.value })}
              />
            </div>
          </CardContent>
        </Card>

        <Card className={cardSurfaceCls}>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Action Buttons (CTAs)</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <label className={labelCls}>Primary Button (Scrolls to Projects)</label>
              <input
                className={inputCls}
                value={form.primaryCtaLabel}
                onChange={(e) => setForm({ ...form, primaryCtaLabel: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Secondary Button (Downloads Resume PDF)</label>
              <input
                className={inputCls}
                value={form.secondaryCtaLabel}
                onChange={(e) => setForm({ ...form, secondaryCtaLabel: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Tertiary Button (Scrolls to Contact)</label>
              <input
                className={inputCls}
                value={form.tertiaryCtaLabel}
                onChange={(e) => setForm({ ...form, tertiaryCtaLabel: e.target.value })}
              />
            </div>
            <div className="pt-2">
              <Button className="w-full" onClick={save}>
                <Save className="h-4 w-4 mr-1.5" /> Save Hero Settings
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

/* ---------- Profile & Brand ---------- */

export function ProfileTab({ notify }: { notify: NotifyFn }) {
  const c = useContent()
  const [form, setForm] = useState<Profile>(c.profile)
  const [siteForm, setSiteForm] = useState<SiteConfig>(c.site)
  const [photoMsg, setPhotoMsg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setForm(c.profile)
  }, [c.profile])

  useEffect(() => {
    setSiteForm(c.site)
  }, [c.site])

  const onPhotoFile = async (file: File) => {
    if (file.size > 1_500_000) {
      setPhotoMsg('Photo too large. Keep it under 1.5 MB or paste a hosted image URL.')
      return
    }
    const sigCheck = await verifyUploadedFileSignature(file, 'image')
    if (!sigCheck.ok) {
      setPhotoMsg(sigCheck.error)
      return
    }
    setPhotoMsg('')
    const reader = new FileReader()
    reader.onload = () => setForm((f) => ({ ...f, photo: String(reader.result || '') }))
    reader.readAsDataURL(file)
  }

  const save = () => {
    c.updateProfile({ ...form, photo: form.photo || c.profile.photo })
    c.updateSite({
      brandMark: siteForm.brandMark,
      brandName: siteForm.brandName,
      navCtaLabel: siteForm.navCtaLabel,
    })
    setPhotoMsg('')
    notify('Profile & branding saved')
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Profile & Branding"
        description="Update your avatar photo, name, role title, and Navbar/Footer brand mark."
      />

      <Card className={cardSurfaceCls}>
        <CardContent className="p-5 space-y-5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="h-20 w-20 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center overflow-hidden ring-2 ring-primary/30 flex-shrink-0">
              {form.photo ? (
                <img src={form.photo} alt={form.name} className="h-full w-full object-cover" />
              ) : (
                <span className="text-xl font-bold text-white">{form.name.slice(0, 2).toUpperCase() || 'YA'}</span>
              )}
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" className="h-9" onClick={() => fileRef.current?.click()}>
                  <Upload className="h-4 w-4 mr-1.5" /> Upload Photo
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9"
                  onClick={() => setForm((f) => ({ ...f, photo: '/images/profile.webp' }))}
                >
                  Use Default Photo
                </Button>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && void onPhotoFile(e.target.files[0])}
              />
              {photoMsg && <p className="text-xs text-destructive">{photoMsg}</p>}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Full Name</label>
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Professional Title</label>
              <input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Photo URL (or upload above)</label>
              <input
                className={inputCls}
                value={form.photo.startsWith('data:') ? '' : form.photo}
                placeholder={form.photo.startsWith('data:') ? 'Uploaded image active' : '/images/profile.webp'}
                onChange={(e) => setForm({ ...form, photo: e.target.value })}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-border/50 grid sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Navbar Brand Mark (2 chars)</label>
              <input
                className={inputCls}
                maxLength={4}
                value={siteForm.brandMark}
                onChange={(e) => setSiteForm({ ...siteForm, brandMark: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Navbar Brand Name</label>
              <input
                className={inputCls}
                value={siteForm.brandName}
                onChange={(e) => setSiteForm({ ...siteForm, brandName: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Navbar CTA Button</label>
              <input
                className={inputCls}
                value={siteForm.navCtaLabel}
                onChange={(e) => setSiteForm({ ...siteForm, navCtaLabel: e.target.value })}
              />
            </div>
          </div>

          <Button onClick={save}>
            <Save className="h-4 w-4 mr-1.5" /> Save Profile &amp; Branding
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

/* ---------- About & Stats ---------- */

const aboutIcons: AboutIconKey[] = ['book', 'map', 'calendar', 'award', 'target', 'users', 'code', 'briefcase']

export function AboutTab({ notify }: { notify: NotifyFn }) {
  const c = useContent()
  const [form, setForm] = useState<AboutContent>(c.about)

  useEffect(() => {
    setForm(c.about)
  }, [c.about])

  const save = () => {
    c.updateAbout(form)
    notify('About section & stats saved')
  }

  const syncStatCounts = () => {
    const nextStats = form.stats.map((s) => {
      if (s.label.toLowerCase().includes('project')) return { ...s, value: c.projects.length }
      if (s.label.toLowerCase().includes('cert')) return { ...s, value: c.certifications.length }
      return s
    })
    setForm({ ...form, stats: nextStats })
    notify('Synced stats with live Projects & Certifications count')
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="About & Animated Stats"
        description="Edit your animated counters, info cards, professional summary, interests, and approach."
        extra={
          <Button size="sm" className="h-9 px-4" onClick={save}>
            <Save className="h-4 w-4 mr-1.5" /> Save About
          </Button>
        }
      />

      <Card className={cardSurfaceCls}>
        <CardContent className="p-5 space-y-4">
          <div>
            <label className={labelCls}>About Subtitle</label>
            <input
              className={inputCls}
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
            />
          </div>

          {/* Stats */}
          <div className="pt-2">
            <div className="flex items-center justify-between mb-2">
              <label className={labelCls}>Animated Stat Counters</label>
              <Button type="button" size="sm" variant="outline" className="h-8 text-xs" onClick={syncStatCounts}>
                <RefreshCw className="h-3 w-3 mr-1" /> Auto-fill Counts
              </Button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {form.stats.map((stat, idx) => (
                <div key={stat.id} className="p-3 rounded-xl border border-border/50 bg-background/50 space-y-2">
                  <div className="grid grid-cols-[1fr_70px] gap-2">
                    <input
                      type="number"
                      className={inputCls}
                      value={stat.value}
                      onChange={(e) => {
                        const next = [...form.stats]
                        next[idx] = { ...stat, value: Number(e.target.value) || 0 }
                        setForm({ ...form, stats: next })
                      }}
                    />
                    <input
                      className={inputCls}
                      placeholder="+"
                      value={stat.suffix}
                      onChange={(e) => {
                        const next = [...form.stats]
                        next[idx] = { ...stat, suffix: e.target.value }
                        setForm({ ...form, stats: next })
                      }}
                    />
                  </div>
                  <input
                    className={inputCls}
                    placeholder="Label"
                    value={stat.label}
                    onChange={(e) => {
                      const next = [...form.stats]
                      next[idx] = { ...stat, label: e.target.value }
                      setForm({ ...form, stats: next })
                    }}
                  />
                  <input
                    className={inputCls}
                    placeholder="Sublabel"
                    value={stat.sublabel}
                    onChange={(e) => {
                      const next = [...form.stats]
                      next[idx] = { ...stat, sublabel: e.target.value }
                      setForm({ ...form, stats: next })
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Info cards */}
      <Card className={cardSurfaceCls}>
        <CardHeader className="pb-2 flex flex-row items-center justify-between">
          <CardTitle className="text-base">Highlight Info Cards</CardTitle>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8"
            onClick={() =>
              setForm({
                ...form,
                infoCards: [
                  ...form.infoCards,
                  { id: generateId(), icon: 'award', label: 'New Highlight', value: 'Value', sub: 'Subtitle' },
                ],
              })
            }
          >
            <Plus className="h-3.5 w-3.5 mr-1" /> Add Card
          </Button>
        </CardHeader>
        <CardContent className="grid sm:grid-cols-2 gap-3">
          {form.infoCards.map((card, idx) => (
            <div key={card.id} className="p-3 rounded-xl border border-border/50 bg-background/50 space-y-2">
              <div className="flex gap-2">
                <select
                  className={cn(inputCls, 'w-28')}
                  value={card.icon}
                  onChange={(e) => {
                    const next = [...form.infoCards]
                    next[idx] = { ...card, icon: e.target.value as AboutIconKey }
                    setForm({ ...form, infoCards: next })
                  }}
                >
                  {aboutIcons.map((ic) => (
                    <option key={ic} value={ic}>{ic}</option>
                  ))}
                </select>
                <input
                  className={inputCls}
                  placeholder="Label"
                  value={card.label}
                  onChange={(e) => {
                    const next = [...form.infoCards]
                    next[idx] = { ...card, label: e.target.value }
                    setForm({ ...form, infoCards: next })
                  }}
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...form, infoCards: form.infoCards.filter((_, i) => i !== idx) })
                  }
                  className="text-muted-foreground hover:text-destructive px-2"
                  aria-label="Remove card"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <input
                className={inputCls}
                placeholder="Main value"
                value={card.value}
                onChange={(e) => {
                  const next = [...form.infoCards]
                  next[idx] = { ...card, value: e.target.value }
                  setForm({ ...form, infoCards: next })
                }}
              />
              <input
                className={inputCls}
                placeholder="Subtext"
                value={card.sub}
                onChange={(e) => {
                  const next = [...form.infoCards]
                  next[idx] = { ...card, sub: e.target.value }
                  setForm({ ...form, infoCards: next })
                }}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Summary & Interests & Approach */}
      <Card className={cardSurfaceCls}>
        <CardContent className="p-5 space-y-4">
          <div>
            <label className={labelCls}>Summary Section Title</label>
            <input
              className={inputCls}
              value={form.summaryTitle}
              onChange={(e) => setForm({ ...form, summaryTitle: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Summary Paragraphs (separate paragraphs with a blank line)</label>
            <textarea
              className={cn(inputCls, 'min-h-36')}
              value={form.summaryParagraphs.join('\n\n')}
              onChange={(e) =>
                setForm({
                  ...form,
                  summaryParagraphs: e.target.value.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
                })
              }
            />
          </div>
          <TagListEditor
            label={form.interestsTitle || 'Technical Interests'}
            values={form.interests}
            onChange={(next) => setForm({ ...form, interests: next })}
            placeholder="e.g. Cloud Native Architecture"
          />

          <div className="pt-2 space-y-2.5">
            <label className={labelCls}>Development Approach Pillars</label>
            {form.approachPoints.map((pt, idx) => (
              <div key={pt.id} className="p-3 rounded-xl border border-border/50 bg-background/50 grid sm:grid-cols-[180px_1fr] gap-2">
                <input
                  className={inputCls}
                  value={pt.title}
                  onChange={(e) => {
                    const next = [...form.approachPoints]
                    next[idx] = { ...pt, title: e.target.value }
                    setForm({ ...form, approachPoints: next })
                  }}
                />
                <input
                  className={inputCls}
                  value={pt.description}
                  onChange={(e) => {
                    const next = [...form.approachPoints]
                    next[idx] = { ...pt, description: e.target.value }
                    setForm({ ...form, approachPoints: next })
                  }}
                />
              </div>
            ))}
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Current Focus Title</label>
              <input
                className={inputCls}
                value={form.currentFocusTitle}
                onChange={(e) => setForm({ ...form, currentFocusTitle: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Closing Statement</label>
              <input
                className={inputCls}
                value={form.closingStatement}
                onChange={(e) => setForm({ ...form, closingStatement: e.target.value })}
              />
            </div>
          </div>
          <div>
            <label className={labelCls}>Current Focus Text</label>
            <textarea
              className={cn(inputCls, 'min-h-20')}
              value={form.currentFocusText}
              onChange={(e) => setForm({ ...form, currentFocusText: e.target.value })}
            />
          </div>
          <Button onClick={save}>
            <Save className="h-4 w-4 mr-1.5" /> Save About Section
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

/* ---------- Resume ---------- */

export function ResumeTab({ notify }: { notify: NotifyFn }) {
  const c = useContent()
  const [pending, setPending] = useState<string | undefined>(c.resumeFile)
  const [subtitle, setSubtitle] = useState(c.sections.resumeSubtitle)
  const [meta, setMeta] = useState(c.sections.resumeMeta)
  const [msg, setMsg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setPending(c.resumeFile)
  }, [c.resumeFile])

  useEffect(() => {
    setSubtitle(c.sections.resumeSubtitle)
    setMeta(c.sections.resumeMeta)
  }, [c.sections.resumeSubtitle, c.sections.resumeMeta])

  const onPdfFile = async (file: File) => {
    if (file.size > 2_000_000) {
      setMsg('PDF too large. Keep it under 2 MB so server sync succeeds.')
      return
    }
    const sigCheck = await verifyUploadedFileSignature(file, 'pdf')
    if (!sigCheck.ok) {
      setMsg(sigCheck.error)
      return
    }
    setMsg('')
    const reader = new FileReader()
    reader.onload = () => setPending(String(reader.result || ''))
    reader.readAsDataURL(file)
  }

  const hasCustom = Boolean(c.resumeFile)
  const dirty = pending !== c.resumeFile

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Resume PDF & Copy"
        description="Upload a custom PDF (synced to both Hero & Resume buttons) or customize the built-in resume info."
      />
      <Card className={cardSurfaceCls}>
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-xl bg-primary/10 flex items-center justify-center">
              <FileText className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold">{hasCustom ? 'Custom uploaded PDF active' : 'Built-in resume active'}</p>
              <p className="text-xs text-muted-foreground">
                {hasCustom
                  ? 'Hero & Resume buttons use your uploaded PDF.'
                  : 'Hero & Resume buttons use /files/Yash_Apar_Resume.pdf.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="h-9" onClick={() => fileRef.current?.click()}>
              <Upload className="h-4 w-4 mr-1.5" /> {pending ? 'Replace PDF' : 'Upload PDF'}
            </Button>
            {pending && (
              <Button variant="outline" size="sm" className="h-9" onClick={() => setPending(undefined)}>
                <RotateCcw className="h-4 w-4 mr-1.5" /> Revert to built-in
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              className="h-9"
              onClick={() => window.open(c.resumeFile || '/files/Yash_Apar_Resume.pdf', '_blank', 'noopener,noreferrer')}
            >
              Preview Active PDF
            </Button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && onPdfFile(e.target.files[0])}
          />
          {msg && <p className="text-xs text-destructive">{msg}</p>}

          <Button
            disabled={!dirty}
            onClick={() => {
              c.updateResume(pending)
              setMsg('')
              notify('Resume PDF saved')
            }}
          >
            <Save className="h-4 w-4 mr-1.5" /> Save Resume PDF
          </Button>

          <div className="pt-4 border-t border-border/50 space-y-3">
            <div>
              <label className={labelCls}>Resume Section Subtitle</label>
              <input className={inputCls} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Footer File Note (e.g. file size / updated date)</label>
              <input className={inputCls} value={meta} onChange={(e) => setMeta(e.target.value)} />
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-9"
              onClick={() => {
                c.updateSections({ resumeSubtitle: subtitle, resumeMeta: meta })
                notify('Resume copy updated')
              }}
            >
              Save Copy
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">
            Tip: Run <code className="px-1.5 py-0.5 rounded bg-muted">python scripts/generate_resume.py</code> locally to regenerate the built-in PDF from your synced portfolio data.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

/* ---------- Contact ---------- */

export function ContactTab({ notify }: { notify: NotifyFn }) {
  const c = useContent()
  const [form, setForm] = useState<ContactInfo>(c.contact)
  const [subtitle, setSubtitle] = useState(c.sections.contactSubtitle)
  const [respTitle, setRespTitle] = useState(c.sections.contactResponseTitle)
  const [respText, setRespText] = useState(c.sections.contactResponseText)
  const [formspreeId, setFormspreeId] = useState(c.sections.formspreeId)

  useEffect(() => {
    setForm(c.contact)
  }, [c.contact])

  useEffect(() => {
    setSubtitle(c.sections.contactSubtitle)
    setRespTitle(c.sections.contactResponseTitle)
    setRespText(c.sections.contactResponseText)
    setFormspreeId(c.sections.formspreeId)
  }, [c.sections])

  const fields: { key: keyof ContactInfo; label: string }[] = [
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'linkedin', label: 'LinkedIn' },
    { key: 'github', label: 'GitHub' },
    { key: 'location', label: 'Location' },
  ]

  const saveAll = () => {
    c.updateContact(form)
    c.updateSections({
      contactSubtitle: subtitle,
      contactResponseTitle: respTitle,
      contactResponseText: respText,
      formspreeId,
    })
    notify('Contact details & form settings saved')
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Contact & Form Settings"
        description="Updates Contact section, Hero social links, Resume header, and Footer links simultaneously."
      />
      <Card className={cardSurfaceCls}>
        <CardContent className="p-5 space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            {fields.map((f) => (
              <div key={f.key} className={f.key === 'location' ? 'sm:col-span-2' : ''}>
                <label className={labelCls}>{f.label}</label>
                <input
                  className={inputCls}
                  value={form[f.key]}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                />
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-border/50 space-y-3">
            <div>
              <label className={labelCls}>Contact Subtitle</label>
              <input className={inputCls} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Response Box Title</label>
                <input className={inputCls} value={respTitle} onChange={(e) => setRespTitle(e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>Formspree Form ID</label>
                <input className={inputCls} value={formspreeId} onChange={(e) => setFormspreeId(e.target.value)} />
              </div>
            </div>
            <div>
              <label className={labelCls}>Response Time Message</label>
              <textarea
                className={cn(inputCls, 'min-h-20')}
                value={respText}
                onChange={(e) => setRespText(e.target.value)}
              />
            </div>
          </div>

          <Button onClick={saveAll}>
            <Save className="h-4 w-4 mr-1.5" /> Save Contact Settings
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

/* ---------- Site, Visibility & Footer ---------- */

const sectionLabels: { key: SectionKey; label: string }[] = [
  { key: 'about', label: 'About Me & Stats' },
  { key: 'skills', label: 'Technical Skills' },
  { key: 'projects', label: 'Featured Projects' },
  { key: 'certifications', label: 'Certifications' },
  { key: 'education', label: 'Education Timeline' },
  { key: 'resume', label: 'Resume Viewer' },
  { key: 'contact', label: 'Contact & Form' },
]

export function SiteTab({ notify }: { notify: NotifyFn }) {
  const c = useContent()
  const [siteForm, setSiteForm] = useState<SiteConfig>(c.site)

  useEffect(() => {
    setSiteForm(c.site)
  }, [c.site])

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Site, Layout & Footer"
        description="Toggle which sections are visible publicly, manage SEO title, Aurora effects, and Footer copy."
      />

      <Card className={cardSurfaceCls}>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Section Visibility</CardTitle>
        </CardHeader>
        <CardContent className="divide-y divide-border/40">
          {sectionLabels.map((item) => (
            <div key={item.key} className="py-3 flex items-center justify-between gap-4">
              <span className="text-sm font-medium">{item.label}</span>
              <Switch
                checked={c.sections.visibility[item.key]}
                onCheckedChange={(val) => {
                  c.updateSections({
                    visibility: { ...c.sections.visibility, [item.key]: val },
                  })
                  notify(`${item.label} ${val ? 'shown' : 'hidden'}`)
                }}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <Card className={cardSurfaceCls}>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" /> Global Appearance, SEO &amp; Footer
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between py-1">
            <div>
              <p className="text-sm font-medium">Background Animation Overlay</p>
              <p className="text-xs text-muted-foreground">Disable for an ultra-minimal static canvas</p>
            </div>
            <Switch
              checked={siteForm.enableAurora}
              onCheckedChange={(val) => {
                setSiteForm({ ...siteForm, enableAurora: val })
                c.updateSite({ enableAurora: val })
                notify(`Aurora background ${val ? 'enabled' : 'disabled'}`)
              }}
            />
          </div>

          <div>
            <label className={labelCls}>Browser Tab Title (SEO)</label>
            <input
              className={inputCls}
              value={siteForm.pageTitle}
              onChange={(e) => setSiteForm({ ...siteForm, pageTitle: e.target.value })}
            />
          </div>

          <div>
            <label className={labelCls}>Footer Bio</label>
            <textarea
              className={cn(inputCls, 'min-h-20')}
              value={siteForm.footerBio}
              onChange={(e) => setSiteForm({ ...siteForm, footerBio: e.target.value })}
            />
          </div>

          <div>
            <label className={labelCls}>Footer Bottom Credit</label>
            <input
              className={inputCls}
              value={siteForm.footerCredit}
              onChange={(e) => setSiteForm({ ...siteForm, footerCredit: e.target.value })}
            />
          </div>

          <Button
            onClick={() => {
              c.updateSite(siteForm)
              notify('Site & footer settings saved')
            }}
          >
            <Save className="h-4 w-4 mr-1.5" /> Save Site Settings
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

/* ---------- Data & Backup ---------- */

export function DataTab({ notify }: { notify: NotifyFn }) {
  const c = useContent()
  const fileRef = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')

  const payloadBytes = new Blob([
    JSON.stringify({
      projects: c.projects,
      skills: c.skills,
      certifications: c.certifications,
      education: c.education,
      contact: c.contact,
      profile: c.profile,
      hero: c.hero,
      about: c.about,
      sections: c.sections,
      site: c.site,
      resumeFile: c.resumeFile,
    }),
  ]).size
  const payloadMb = (payloadBytes / (1024 * 1024)).toFixed(2)
  const nearLimit = payloadBytes > 3_500_000

  const onImport = (file: File) => {
    const reader = new FileReader()
    reader.onload = () => {
      const ok = c.importData(String(reader.result || ''))
      setMsg(ok ? 'Import successful — all sections updated.' : 'Import failed — invalid JSON format.')
      if (ok) notify('Backup JSON imported')
    }
    reader.readAsText(file)
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Data & Backup Tools"
        description="Monitor sync payload size, export full JSON backups, or restore defaults."
      />

      <Card className={cardSurfaceCls}>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Storage &amp; Sync Footprint</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">Current JSON payload size</span>
            <span className={cn('font-mono font-semibold', nearLimit ? 'text-amber-500' : 'text-emerald-500')}>
              {payloadMb} MB / 4.50 MB limit
            </span>
          </div>
          <div className="h-2 rounded-full bg-muted overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all',
                nearLimit ? 'bg-amber-500' : 'bg-gradient-to-r from-primary to-accent'
              )}
              style={{ width: `${Math.min(100, (payloadBytes / 4_500_000) * 100)}%` }}
            />
          </div>
          {nearLimit && (
            <p className="text-xs text-amber-500 flex items-center gap-1.5 pt-1">
              <AlertTriangle className="h-3.5 w-3.5" />
              Approaching Vercel 4.5 MB request limit — consider using external image URLs instead of large uploads.
            </p>
          )}
        </CardContent>
      </Card>

      <Card className={cardSurfaceCls}>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Export / Import JSON</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-9"
              onClick={() => {
                c.exportData()
                notify('Exported portfolio-content.json')
              }}
            >
              <Download className="h-4 w-4 mr-1.5" /> Export JSON
            </Button>
            <Button variant="outline" size="sm" className="h-9" onClick={() => fileRef.current?.click()}>
              <Upload className="h-4 w-4 mr-1.5" /> Import JSON
            </Button>
            <Button
              variant="premium"
              size="sm"
              className="h-9"
              onClick={() => {
                void c.syncNow().then((ok) => notify(ok ? 'Synced with server' : 'Sync failed — check server'))
              }}
            >
              <RefreshCw className="h-4 w-4 mr-1.5" /> Force Sync Now
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])}
            />
          </div>
          {msg && <p className="text-xs font-medium text-primary">{msg}</p>}
        </CardContent>
      </Card>

      <Card className={cn(cardSurfaceCls, 'border-destructive/30')}>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Wrench className="h-4 w-4 text-destructive" /> Danger Zone — Reset All
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <DangerResetBox c={c} notify={notify} />
          <p className="text-xs text-muted-foreground">
            Clears localStorage and deletes the remote server override so the site returns to its shipped state. Requires passcode re-verification.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

function DangerResetBox({ c, notify }: { c: ReturnType<typeof useContent>; notify: NotifyFn }) {
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [pass, setPass] = useState('')
  const [totp, setTotp] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const showTotp = isMfaServerEnabled()

  const executeReset = async () => {
    setBusy(true)
    setErr('')
    const first = await c.resetAll()
    if (first.ok) {
      setBusy(false)
      setConfirmOpen(false)
      setPass('')
      setTotp('')
      notify('Reset all content to defaults')
      return
    }
    if (!first.reauthRequired) {
      setBusy(false)
      setErr(first.error || 'Reset failed')
      return
    }
    if (!pass.trim()) {
      setBusy(false)
      setErr('Enter your admin passcode to authorize resetting all data.')
      return
    }
    const reauth = await reauthenticateAdmin(pass, totp)
    if (!reauth.ok) {
      setBusy(false)
      setErr(reauth.error || 'Verification failed')
      return
    }
    const retry = await c.resetAll()
    setBusy(false)
    if (retry.ok) {
      setConfirmOpen(false)
      setPass('')
      setTotp('')
      notify('Reset all content to defaults')
    } else {
      setErr(retry.error || 'Reset failed after verification')
    }
  }

  if (!confirmOpen) {
    return (
      <Button
        variant="destructive"
        size="sm"
        className="h-9"
        onClick={() => {
          setErr('')
          setConfirmOpen(true)
        }}
      >
        <RotateCcw className="h-4 w-4 mr-1.5" /> Reset Everything to Defaults
      </Button>
    )
  }

  return (
    <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-3.5 space-y-2.5">
      <p className="text-xs font-semibold text-destructive">
        Confirm permanent reset — enter admin passcode{showTotp ? ' & 2FA code' : ''}:
      </p>
      <div className="flex flex-wrap gap-2">
        <input
          type="password"
          placeholder="Admin passcode"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          className={cn(inputCls, 'h-9 max-w-xs text-xs')}
        />
        {showTotp && (
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="6-digit 2FA"
            value={totp}
            onChange={(e) => setTotp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className={cn(inputCls, 'h-9 w-32 font-mono text-xs')}
          />
        )}
        <Button variant="destructive" size="sm" className="h-9" disabled={busy} onClick={() => void executeReset()}>
          {busy ? 'Resetting…' : 'Confirm Reset'}
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-9"
          disabled={busy}
          onClick={() => {
            setConfirmOpen(false)
            setPass('')
            setTotp('')
            setErr('')
          }}
        >
          Cancel
        </Button>
      </div>
      {err && <p className="text-xs text-destructive font-medium">{err}</p>}
    </div>
  )
}
