import { useEffect, useRef, useState } from 'react'
import { Edit3, ExternalLink, Image as ImageIcon, Search, Star, Trash2, Upload, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'
import { Switch } from '@/components/ui/Switch'
import { useContent } from '@/context/ContentContext'
import { cn, generateId, verifyUploadedFileSignature } from '@/lib/utils'
import {
  cardSurfaceCls, EmptyNote, inputCls, labelCls, OrderButtons, SectionHeader,
} from './AdminUi'

type NotifyFn = (message: string, undo?: () => void) => void

const lines = (s: string | undefined): string[] =>
  (s || '').split('\n').map((x) => x.trim()).filter(Boolean)

/* ---------- Projects ---------- */

export function ProjectsTab({ notify }: { notify: NotifyFn }) {
  const c = useContent()
  const [editId, setEditId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'featured'>('all')
  const [subtitle, setSubtitle] = useState(c.sections.projectsSubtitle)
  const [form, setForm] = useState<Record<string, string>>({})
  const [thumbMsg, setThumbMsg] = useState('')
  const [previewErr, setPreviewErr] = useState(false)
  const thumbFileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setPreviewErr(false)
  }, [form.imageUrl])

  const onThumbFile = async (file: File) => {
    if (file.size > 4_000_000) {
      setThumbMsg('Image file too large (>4 MB). Use a smaller PNG/JPG/WebP image.')
      return
    }
    const sigCheck = await verifyUploadedFileSignature(file, 'image')
    if (!sigCheck.ok) {
      setThumbMsg(sigCheck.error)
      return
    }
    setThumbMsg('')
    const reader = new FileReader()
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '')
      if (file.size <= 250_000) {
        setForm((f) => ({ ...f, imageUrl: rawDataUrl }))
        return
      }
      const img = new Image()
      img.onload = () => {
        const maxW = 960
        const scale = img.width > maxW ? maxW / img.width : 1
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          setForm((f) => ({ ...f, imageUrl: rawDataUrl }))
          return
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        const compressed = canvas.toDataURL('image/webp', 0.82)
        if (compressed.length > 1_200_000) {
          setThumbMsg('Compressed image is still too large (>900 KB). Use a smaller image or URL.')
          return
        }
        setForm((f) => ({ ...f, imageUrl: compressed }))
      }
      img.onerror = () => {
        setThumbMsg('Unable to decode image file.')
      }
      img.src = rawDataUrl
    }
    reader.readAsDataURL(file)
  }

  const openEdit = (id?: string) => {
    if (!id) {
      setForm({
        title: '', description: '', technologies: '', githubUrl: '', liveUrl: '',
        imageUrl: '', achievements: '', timeframe: '', role: '', featured: 'yes',
      })
      setCreating(true)
      setEditId(null)
      setThumbMsg('')
      return
    }
    const p = c.projects.find((x) => x.id === id)
    if (!p) return
    setForm({
      title: p.title,
      description: p.description,
      technologies: (p.technologies || []).join('\n'),
      githubUrl: p.githubUrl,
      liveUrl: p.liveUrl || '',
      imageUrl: p.imageUrl,
      achievements: (p.achievements || []).join('\n'),
      timeframe: p.timeframe || '',
      role: p.role || '',
      featured: p.featured ? 'yes' : 'no',
    })
    setCreating(false)
    setEditId(id)
    setThumbMsg('')
  }

  const save = () => {
    if (!form.title?.trim()) return
    const patch = {
      title: form.title.trim(),
      description: form.description || '',
      technologies: lines(form.technologies),
      githubUrl: form.githubUrl || '',
      liveUrl: form.liveUrl || undefined,
      imageUrl: form.imageUrl || '',
      achievements: lines(form.achievements),
      timeframe: form.timeframe || undefined,
      role: form.role || undefined,
      featured: form.featured === 'yes',
    }
    if (creating) {
      c.addItem('projects', { ...patch, id: generateId(), order: c.projects.length + 1 })
      setCreating(false)
      notify(`Added "${patch.title}"`)
    } else if (editId) {
      c.updateItem('projects', editId, patch)
      setEditId(null)
      notify(`Updated "${patch.title}"`)
    }
  }

  const handleDelete = (id: string, title: string) => {
    const snapshot = [...c.projects]
    c.removeItem('projects', id)
    notify(`Deleted "${title}"`, () => c.restoreCollection('projects', snapshot))
  }

  const shown = creating ? null : c.projects.find((p) => p.id === editId) || null
  const filtered = c.projects.filter((p) => {
    if (filter === 'featured' && !p.featured) return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      p.title.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.technologies.some((t) => t.toLowerCase().includes(q))
    )
  })

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Projects"
        description="Manage featured & additional portfolio projects, thumbnails, and links."
        onAdd={() => openEdit()}
        addLabel="Add Project"
      />

      {/* Section subtitle */}
      <Card className={cardSurfaceCls}>
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="flex-1">
            <label className={labelCls}>Section Subtitle</label>
            <input
              className={inputCls}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>
          <Button
            size="sm"
            variant="outline"
            className="h-10"
            onClick={() => {
              c.updateSections({ projectsSubtitle: subtitle })
              notify('Projects subtitle saved')
            }}
          >
            Save Subtitle
          </Button>
        </CardContent>
      </Card>

      {(creating || shown) && (
        <Card className={cn(cardSurfaceCls, 'border-primary/40')}>
          <CardContent className="p-5 space-y-3.5">
            <p className="text-sm font-bold">{creating ? 'New Project' : `Editing: ${shown?.title}`}</p>
            <input
              className={inputCls}
              placeholder="Project Title"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            <textarea
              className={cn(inputCls, 'min-h-24')}
              placeholder="Project description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Technologies (one per line)</label>
                <textarea
                  className={cn(inputCls, 'min-h-24')}
                  value={form.technologies}
                  onChange={(e) => setForm({ ...form, technologies: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Key Achievements (one per line)</label>
                <textarea
                  className={cn(inputCls, 'min-h-24')}
                  value={form.achievements}
                  onChange={(e) => setForm({ ...form, achievements: e.target.value })}
                />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>GitHub URL</label>
                <input
                  className={inputCls}
                  placeholder="https://github.com/..."
                  value={form.githubUrl}
                  onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Live Demo URL (optional)</label>
                <input
                  className={inputCls}
                  placeholder="https://..."
                  value={form.liveUrl}
                  onChange={(e) => setForm({ ...form, liveUrl: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2.5">
              <label className={labelCls}>
                Thumbnail Image (upload file or paste URL — falls back to initials if blank/unreachable)
              </label>
              <div className="flex flex-col sm:flex-row gap-3 items-start">
                <div className="w-full sm:w-44 aspect-video rounded-xl border border-border/60 bg-gradient-to-br from-primary/15 to-accent/15 overflow-hidden flex items-center justify-center flex-shrink-0">
                  {form.imageUrl && !previewErr ? (
                    <img
                      src={form.imageUrl}
                      alt={form.title || 'Project thumbnail preview'}
                      className="h-full w-full object-cover"
                      onError={() => setPreviewErr(true)}
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-1 text-muted-foreground/70">
                      <ImageIcon className="h-5 w-5" />
                      <span className="text-[10px]">Initials fallback</span>
                    </div>
                  )}
                </div>
                <div className="flex-1 w-full space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-9"
                      onClick={() => thumbFileRef.current?.click()}
                    >
                      <Upload className="h-3.5 w-3.5 mr-1.5" />
                      {form.imageUrl?.startsWith('data:') ? 'Replace Uploaded Image' : 'Upload Image'}
                    </Button>
                    {form.imageUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-9 text-muted-foreground hover:text-destructive"
                        onClick={() => {
                          setForm({ ...form, imageUrl: '' })
                          setThumbMsg('')
                        }}
                      >
                        <X className="h-3.5 w-3.5 mr-1" /> Clear
                      </Button>
                    )}
                  </div>
                  <input
                    ref={thumbFileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0]
                      if (f) void onThumbFile(f)
                      e.target.value = ''
                    }}
                  />
                  <input
                    className={inputCls}
                    placeholder={
                      form.imageUrl?.startsWith('data:')
                        ? 'Uploaded image active (or paste URL to replace)'
                        : '/images/projects/demo.jpg or https://...'
                    }
                    value={form.imageUrl?.startsWith('data:') ? '' : form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  />
                  {thumbMsg && <p className="text-xs text-destructive">{thumbMsg}</p>}
                </div>
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className={labelCls}>Timeframe</label>
                <input
                  className={inputCls}
                  placeholder="Academic Project - 2024"
                  value={form.timeframe}
                  onChange={(e) => setForm({ ...form, timeframe: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Your Role</label>
                <input
                  className={inputCls}
                  placeholder="Full-Stack Developer"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Placement</label>
                <select
                  className={inputCls}
                  value={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.value })}
                >
                  <option value="yes">Featured Project</option>
                  <option value="no">Additional Project</option>
                </select>
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <Button size="sm" className="h-9 px-4" onClick={save}>
                Save Project
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-9"
                onClick={() => {
                  setCreating(false)
                  setEditId(null)
                }}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Search & filter bar */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            className={cn(inputCls, 'pl-10')}
            placeholder="Search projects by title or tech…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-1.5">
          {(['all', 'featured'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                'px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors capitalize',
                filter === f
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-card/80 border-border/60 text-muted-foreground hover:text-foreground'
              )}
            >
              {f === 'all' ? `All (${c.projects.length})` : `Featured (${c.projects.filter((p) => p.featured).length})`}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyNote text="No matching projects found." />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((p) => {
            const globalIndex = c.projects.findIndex((x) => x.id === p.id)
            return (
              <Card key={p.id} className={cardSurfaceCls}>
                <CardContent className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-sm truncate">{p.title}</p>
                      {p.featured && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 text-[10px] font-bold">
                          Featured
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                      {p.role || 'Developer'} · {p.technologies?.join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        c.updateItem('projects', p.id, { featured: !p.featured })
                        notify(p.featured ? 'Removed from Featured' : 'Marked as Featured')
                      }}
                      className={cn(
                        'h-8 w-8 rounded-lg border flex items-center justify-center transition-colors',
                        p.featured
                          ? 'border-amber-500/40 bg-amber-500/10 text-amber-500'
                          : 'border-border/60 text-muted-foreground hover:text-foreground'
                      )}
                      title={p.featured ? 'Unfeature project' : 'Feature project'}
                    >
                      <Star className={cn('h-3.5 w-3.5', p.featured && 'fill-current')} />
                    </button>
                    <OrderButtons
                      onUp={() => c.reorderItem('projects', p.id, 'up')}
                      onDown={() => c.reorderItem('projects', p.id, 'down')}
                      disableUp={globalIndex <= 0}
                      disableDown={globalIndex >= c.projects.length - 1}
                    />
                    {p.githubUrl && (
                      <a
                        href={p.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-8 w-8 rounded-lg border border-border/60 flex items-center justify-center text-muted-foreground hover:text-foreground"
                        title="Open GitHub"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <Button variant="outline" size="sm" className="h-8 px-3" onClick={() => openEdit(p.id)}>
                      <Edit3 className="h-3.5 w-3.5 mr-1" /> Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="h-8 w-8 p-0"
                      onClick={() => handleDelete(p.id, p.title)}
                      aria-label={`Delete ${p.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

/* ---------- Skills ---------- */

const skillCategories = ['languages', 'frontend', 'backend', 'databases', 'analytics', 'tools'] as const
const skillLevels = ['beginner', 'intermediate', 'advanced', 'expert'] as const
const emojiShortcuts = ['🐍', '⚛️', '🟨', '🔷', '🌐', '🎨', '🟢', '🗃️', '🍃', '📊', '📝', '🐙', '☁️', '🤖', '⚡']

export function SkillsTab({ notify }: { notify: NotifyFn }) {
  const c = useContent()
  const [editId, setEditId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [catFilter, setCatFilter] = useState<string>('all')
  const [search, setSearch] = useState('')
  const [form, setForm] = useState({ name: '', icon: '⚡', category: 'languages', level: 'intermediate' })
  const [subtitle, setSubtitle] = useState(c.sections.skillsSubtitle)
  const [journeyTitle, setJourneyTitle] = useState(c.sections.skillsJourneyTitle)
  const [journeyText, setJourneyText] = useState(c.sections.skillsJourneyParagraphs.join('\n\n'))

  const openEdit = (id?: string) => {
    if (!id) {
      setForm({ name: '', icon: '⚡', category: 'languages', level: 'intermediate' })
      setCreating(true)
      setEditId(null)
      return
    }
    const s = c.skills.find((x) => x.id === id)
    if (!s) return
    setForm({ name: s.name, icon: s.icon || '⚡', category: s.category, level: s.level || 'intermediate' })
    setCreating(false)
    setEditId(id)
  }

  const save = () => {
    if (!form.name.trim()) return
    const data = {
      name: form.name.trim(),
      icon: form.icon || undefined,
      category: form.category as (typeof skillCategories)[number],
      level: form.level as (typeof skillLevels)[number],
    }
    if (creating) {
      c.addItem('skills', { ...data, id: generateId(), order: c.skills.length + 1 })
      notify(`Added skill "${data.name}"`)
    } else if (editId) {
      c.updateItem('skills', editId, data)
      notify(`Updated skill "${data.name}"`)
    }
    setCreating(false)
    setEditId(null)
  }

  const handleDelete = (id: string, name: string) => {
    const snapshot = [...c.skills]
    c.removeItem('skills', id)
    notify(`Deleted "${name}"`, () => c.restoreCollection('skills', snapshot))
  }

  const filtered = c.skills.filter((s) => {
    if (catFilter !== 'all' && s.category !== catFilter) return false
    const q = search.trim().toLowerCase()
    return !q || s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q)
  })

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Skills & Tech Stack"
        description="Add, categorize, reorder, and tune proficiency levels plus the Skill Journey banner."
        onAdd={() => openEdit()}
        addLabel="Add Skill"
      />

      {(creating || editId) && (
        <Card className={cn(cardSurfaceCls, 'border-primary/40')}>
          <CardContent className="p-5 space-y-3">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Skill Name</label>
                <input
                  className={inputCls}
                  placeholder="e.g. FastAPI"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div>
                <label className={labelCls}>Icon Emoji</label>
                <input
                  className={inputCls}
                  placeholder="⚡"
                  value={form.icon}
                  onChange={(e) => setForm({ ...form, icon: e.target.value })}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {emojiShortcuts.map((em) => (
                <button
                  key={em}
                  type="button"
                  onClick={() => setForm({ ...form, icon: em })}
                  className={cn(
                    'h-8 w-8 rounded-lg border text-base flex items-center justify-center transition-colors',
                    form.icon === em ? 'border-primary bg-primary/15' : 'border-border/50 hover:bg-muted'
                  )}
                >
                  {em}
                </button>
              ))}
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Category</label>
                <select
                  className={inputCls}
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {skillCategories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Proficiency Level</label>
                <select
                  className={inputCls}
                  value={form.level}
                  onChange={(e) => setForm({ ...form, level: e.target.value })}
                >
                  {skillLevels.map((l) => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" className="h-9 px-4" onClick={save}>Save Skill</Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-9"
                onClick={() => {
                  setCreating(false)
                  setEditId(null)
                }}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Search & Category chips */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            className={cn(inputCls, 'pl-10')}
            placeholder="Filter skills…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(['all', ...skillCategories] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCatFilter(cat)}
              className={cn(
                'px-3 py-1.5 rounded-full text-xs font-medium border capitalize transition-colors',
                catFilter === cat
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-card/80 border-border/60 text-muted-foreground hover:text-foreground'
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyNote text="No skills match that filter." />
      ) : (
        <div className="space-y-2 max-h-[52vh] overflow-y-auto pr-1">
          {filtered.map((s) => {
            const globalIndex = c.skills.findIndex((x) => x.id === s.id)
            return (
              <Card key={s.id} className={cardSurfaceCls}>
                <CardContent className="p-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xl flex-shrink-0">{s.icon || '⚡'}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{s.name}</p>
                      <p className="text-xs text-muted-foreground capitalize">
                        {s.category} · {s.level || 'intermediate'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <OrderButtons
                      onUp={() => c.reorderItem('skills', s.id, 'up')}
                      onDown={() => c.reorderItem('skills', s.id, 'down')}
                      disableUp={globalIndex <= 0}
                      disableDown={globalIndex >= c.skills.length - 1}
                    />
                    <Button variant="outline" size="sm" className="h-8 px-3" onClick={() => openEdit(s.id)}>
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="h-8 w-8 p-0"
                      onClick={() => handleDelete(s.id, s.name)}
                      aria-label={`Delete ${s.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Skills section copy */}
      <Card className={cardSurfaceCls}>
        <CardContent className="p-4 space-y-3">
          <p className="text-sm font-bold">Skills Section Copy & Journey Box</p>
          <div>
            <label className={labelCls}>Section Subtitle</label>
            <input className={inputCls} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Journey Card Heading</label>
            <input className={inputCls} value={journeyTitle} onChange={(e) => setJourneyTitle(e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Journey Paragraphs (separate with blank line)</label>
            <textarea
              className={cn(inputCls, 'min-h-24')}
              value={journeyText}
              onChange={(e) => setJourneyText(e.target.value)}
            />
          </div>
          <Button
            size="sm"
            className="h-9 px-4"
            onClick={() => {
              c.updateSections({
                skillsSubtitle: subtitle,
                skillsJourneyTitle: journeyTitle,
                skillsJourneyParagraphs: journeyText.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean),
              })
              notify('Skills section copy saved')
            }}
          >
            Save Copy
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}

/* ---------- Certifications ---------- */

const certCategories = ['ai-ml', 'cybersecurity', 'business', 'cloud', 'database', 'analytics'] as const

export function CertsTab({ notify }: { notify: NotifyFn }) {
  const c = useContent()
  const [editId, setEditId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [search, setSearch] = useState('')
  const [subtitle, setSubtitle] = useState(c.sections.certificationsSubtitle)
  const [form, setForm] = useState<Record<string, string>>({})

  const openEdit = (id?: string) => {
    if (!id) {
      setForm({
        title: '', issuer: '', issueDate: '', category: 'business', priority: '0',
        verificationUrl: '', credentialId: '', imageUrl: '',
      })
      setCreating(true)
      setEditId(null)
      return
    }
    const p = c.certifications.find((x) => x.id === id)
    if (!p) return
    setForm({
      title: p.title,
      issuer: p.issuer,
      issueDate: p.issueDate,
      category: p.category,
      priority: String(p.priority),
      verificationUrl: p.verificationUrl || '',
      credentialId: p.credentialId || '',
      imageUrl: p.imageUrl || '',
    })
    setCreating(false)
    setEditId(id)
  }

  const save = () => {
    if (!form.title?.trim()) return
    const data = {
      title: form.title.trim(),
      issuer: form.issuer || '',
      issueDate: form.issueDate || '',
      category: form.category as (typeof certCategories)[number],
      priority: Number(form.priority) || 0,
      verificationUrl: form.verificationUrl || undefined,
      credentialId: form.credentialId || undefined,
      imageUrl: form.imageUrl || undefined,
    }
    if (creating) {
      c.addItem('certifications', { ...data, id: generateId() })
      notify(`Added "${data.title}"`)
    } else if (editId) {
      c.updateItem('certifications', editId, data)
      notify(`Updated "${data.title}"`)
    }
    setCreating(false)
    setEditId(null)
  }

  const handleDelete = (id: string, title: string) => {
    const snapshot = [...c.certifications]
    c.removeItem('certifications', id)
    notify(`Deleted "${title}"`, () => c.restoreCollection('certifications', snapshot))
  }

  const filtered = c.certifications.filter((cert) => {
    const q = search.trim().toLowerCase()
    return (
      !q ||
      cert.title.toLowerCase().includes(q) ||
      cert.issuer.toLowerCase().includes(q) ||
      cert.category.toLowerCase().includes(q)
    )
  })

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Certifications"
        description="Manage industry credentials and control whether dates & verify links appear publicly."
        onAdd={() => openEdit()}
        addLabel="Add Certification"
      />

      {/* Display settings + Subtitle */}
      <Card className={cardSurfaceCls}>
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">Show Issue Dates, Credential IDs &amp; Verify Buttons</p>
              <p className="text-xs text-muted-foreground">
                Keep off for minimal Title + Issuer cards, or turn on to display full verification links.
              </p>
            </div>
            <Switch
              checked={c.sections.showCertMeta}
              onCheckedChange={(val) => {
                c.updateSections({ showCertMeta: val })
                notify(val ? 'Credential details enabled on site' : 'Credential details hidden on site')
              }}
            />
          </div>
          <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-border/50">
            <input
              className={inputCls}
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="Certifications section subtitle"
            />
            <Button
              size="sm"
              variant="outline"
              className="h-10 flex-shrink-0"
              onClick={() => {
                c.updateSections({ certificationsSubtitle: subtitle })
                notify('Certifications subtitle saved')
              }}
            >
              Save Subtitle
            </Button>
          </div>
        </CardContent>
      </Card>

      {(creating || editId) && (
        <Card className={cn(cardSurfaceCls, 'border-primary/40')}>
          <CardContent className="p-5 grid sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className={labelCls}>Certificate Title</label>
              <input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Issuing Organization</label>
              <input className={inputCls} value={form.issuer} onChange={(e) => setForm({ ...form, issuer: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Issue Date</label>
              <input className={inputCls} type="date" value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <select className={inputCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {certCategories.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Priority</label>
              <input className={inputCls} type="number" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Verification URL (optional)</label>
              <input className={inputCls} value={form.verificationUrl} onChange={(e) => setForm({ ...form, verificationUrl: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Credential ID (optional)</label>
              <input className={inputCls} value={form.credentialId} onChange={(e) => setForm({ ...form, credentialId: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Badge Image URL (optional)</label>
              <input className={inputCls} value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
            </div>
            <div className="sm:col-span-2 flex gap-2 pt-1">
              <Button size="sm" className="h-9 px-4" onClick={save}>Save Certification</Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-9"
                onClick={() => {
                  setCreating(false)
                  setEditId(null)
                }}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="relative">
        <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          className={cn(inputCls, 'pl-10')}
          placeholder="Search certifications…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyNote text="No certifications found." />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((p) => {
            const globalIndex = c.certifications.findIndex((x) => x.id === p.id)
            return (
              <Card key={p.id} className={cardSurfaceCls}>
                <CardContent className="p-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{p.title}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {p.issuer} · {p.category}{p.issueDate ? ` · ${p.issueDate}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <OrderButtons
                      onUp={() => c.reorderItem('certifications', p.id, 'up')}
                      onDown={() => c.reorderItem('certifications', p.id, 'down')}
                      disableUp={globalIndex <= 0}
                      disableDown={globalIndex >= c.certifications.length - 1}
                    />
                    <Button variant="outline" size="sm" className="h-8 px-3" onClick={() => openEdit(p.id)}>
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      className="h-8 w-8 p-0"
                      onClick={() => handleDelete(p.id, p.title)}
                      aria-label={`Delete ${p.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

/* ---------- Education ---------- */

export function EducationTab({ notify }: { notify: NotifyFn }) {
  const c = useContent()
  const [editId, setEditId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [subtitle, setSubtitle] = useState(c.sections.educationSubtitle)
  const [form, setForm] = useState<Record<string, string>>({})

  const openEdit = (id?: string) => {
    if (!id) {
      setForm({
        degree: '', institution: '', branch: '', duration: '', status: 'completed',
        expectedGraduation: '', cgpa: '', achievements: '',
      })
      setCreating(true)
      setEditId(null)
      return
    }
    const p = c.education.find((x) => x.id === id)
    if (!p) return
    setForm({
      degree: p.degree,
      institution: p.institution,
      branch: p.branch,
      duration: p.duration,
      status: p.status,
      expectedGraduation: p.expectedGraduation || '',
      cgpa: p.cgpa || '',
      achievements: (p.achievements || []).join('\n'),
    })
    setCreating(false)
    setEditId(id)
  }

  const save = () => {
    if (!form.degree?.trim()) return
    const data = {
      degree: form.degree.trim(),
      institution: form.institution || '',
      branch: form.branch || '',
      duration: form.duration || '',
      status: (form.status as 'completed' | 'current' | 'expected') || 'completed',
      expectedGraduation: form.expectedGraduation || undefined,
      cgpa: form.cgpa || undefined,
      achievements: lines(form.achievements),
    }
    if (creating) {
      c.addItem('education', { ...data, id: generateId(), order: c.education.length + 1 })
      notify(`Added "${data.degree}"`)
    } else if (editId) {
      c.updateItem('education', editId, data)
      notify(`Updated "${data.degree}"`)
    }
    setCreating(false)
    setEditId(null)
  }

  const handleDelete = (id: string, title: string) => {
    const snapshot = [...c.education]
    c.removeItem('education', id)
    notify(`Deleted "${title}"`, () => c.restoreCollection('education', snapshot))
  }

  return (
    <div className="space-y-4">
      <SectionHeader
        title="Education"
        description="Manage degrees, diplomas, ITI credentials, CGPA, and key highlights."
        onAdd={() => openEdit()}
        addLabel="Add Entry"
      />

      <Card className={cardSurfaceCls}>
        <CardContent className="p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="flex-1">
            <label className={labelCls}>Section Subtitle</label>
            <input className={inputCls} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
          </div>
          <Button
            size="sm"
            variant="outline"
            className="h-10"
            onClick={() => {
              c.updateSections({ educationSubtitle: subtitle })
              notify('Education subtitle saved')
            }}
          >
            Save Subtitle
          </Button>
        </CardContent>
      </Card>

      {(creating || editId) && (
        <Card className={cn(cardSurfaceCls, 'border-primary/40')}>
          <CardContent className="p-5 grid sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Degree / Program</label>
              <input className={inputCls} value={form.degree} onChange={(e) => setForm({ ...form, degree: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Institution</label>
              <input className={inputCls} value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Branch / Trade</label>
              <input className={inputCls} value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Duration</label>
              <input className={inputCls} placeholder="2024–2028" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="completed">Completed</option>
                <option value="current">Current</option>
                <option value="expected">Expected</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Expected Graduation Year (optional)</label>
              <input className={inputCls} value={form.expectedGraduation} onChange={(e) => setForm({ ...form, expectedGraduation: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>CGPA / Grade (optional)</label>
              <input className={inputCls} value={form.cgpa} onChange={(e) => setForm({ ...form, cgpa: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelCls}>Key Highlights (one per line)</label>
              <textarea
                className={cn(inputCls, 'min-h-24')}
                value={form.achievements}
                onChange={(e) => setForm({ ...form, achievements: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2 flex gap-2">
              <Button size="sm" className="h-9 px-4" onClick={save}>Save Entry</Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-9"
                onClick={() => {
                  setCreating(false)
                  setEditId(null)
                }}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {c.education.length === 0 ? (
        <EmptyNote text="No education entries yet." />
      ) : (
        <div className="space-y-2.5">
          {c.education.map((p, idx) => (
            <Card key={p.id} className={cardSurfaceCls}>
              <CardContent className="p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{p.degree} — {p.institution}</p>
                  <p className="text-xs text-muted-foreground truncate capitalize">
                    {p.branch} · {p.duration} · {p.status}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <OrderButtons
                    onUp={() => c.reorderItem('education', p.id, 'up')}
                    onDown={() => c.reorderItem('education', p.id, 'down')}
                    disableUp={idx === 0}
                    disableDown={idx === c.education.length - 1}
                  />
                  <Button variant="outline" size="sm" className="h-8 px-3" onClick={() => openEdit(p.id)}>
                    Edit
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    className="h-8 w-8 p-0"
                    onClick={() => handleDelete(p.id, p.degree)}
                    aria-label={`Delete ${p.degree}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
