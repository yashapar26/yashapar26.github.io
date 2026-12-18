import { useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  ArrowDown, ArrowUp, CheckCircle2, Command, Plus, RefreshCw, Search, Undo2, X,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useContent } from '@/context/ContentContext'
import { cn } from '@/lib/utils'

export const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl border border-border/60 bg-secondary/70 text-foreground text-sm outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all placeholder:text-muted-foreground/60'

export const labelCls = 'block text-xs font-semibold text-muted-foreground mb-1.5'

export const cardSurfaceCls =
  'rounded-3xl border border-border/55 bg-card/80 backdrop-blur-2xl shadow-lg shadow-black/5 dark:shadow-black/25'

export interface ToastNotice {
  id: string
  message: string
  undo?: () => void
}

export function SectionHeader({
  title,
  description,
  onAdd,
  addLabel,
  extra,
}: {
  title: string
  description?: string
  onAdd?: () => void
  addLabel?: string
  extra?: ReactNode
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5 pb-4 border-b border-border/50">
      <div>
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      <div className="flex items-center gap-2">
        {extra}
        {onAdd && (
          <Button size="sm" variant="default" className="h-9 px-4" onClick={onAdd}>
            <Plus className="h-4 w-4 mr-1.5" />
            {addLabel || 'Add'}
          </Button>
        )}
      </div>
    </div>
  )
}

export function EmptyNote({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-border/70 bg-muted/20 py-10 px-4 text-center">
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  )
}

export function SyncBadge() {
  const { syncStatus, syncNow } = useContent()
  const s = syncStatus
  const dot =
    s.state === 'ok'
      ? 'bg-emerald-500'
      : s.state === 'error'
        ? 'bg-red-500'
        : s.state === 'saving'
          ? 'bg-amber-400 animate-pulse'
          : 'bg-muted-foreground/40'
  const txt =
    s.state === 'error'
      ? 'text-red-500 border-red-500/30 bg-red-500/5'
      : s.state === 'ok'
        ? 'text-emerald-600 dark:text-emerald-400 border-emerald-500/30 bg-emerald-500/5'
        : 'text-muted-foreground border-border/60 bg-background/50'

  return (
    <button
      type="button"
      onClick={() => void syncNow()}
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted/60',
        txt
      )}
      title={`${s.message} — Click to sync now`}
    >
      <span className={cn('h-2 w-2 rounded-full flex-shrink-0', dot)} />
      <span className="hidden md:inline">{s.message}</span>
      <RefreshCw className={cn('h-3 w-3 opacity-70', s.state === 'saving' && 'animate-spin')} />
    </button>
  )
}

export function OrderButtons({
  onUp,
  onDown,
  disableUp,
  disableDown,
}: {
  onUp: () => void
  onDown: () => void
  disableUp?: boolean
  disableDown?: boolean
}) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={onUp}
        disabled={disableUp}
        className="h-8 w-8 rounded-lg border border-border/60 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 disabled:pointer-events-none transition-colors"
        aria-label="Move up"
      >
        <ArrowUp className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={onDown}
        disabled={disableDown}
        className="h-8 w-8 rounded-lg border border-border/60 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-30 disabled:pointer-events-none transition-colors"
        aria-label="Move down"
      >
        <ArrowDown className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

export function TagListEditor({
  label,
  values,
  onChange,
  placeholder = 'Add item and press Enter',
}: {
  label: string
  values: string[]
  onChange: (next: string[]) => void
  placeholder?: string
}) {
  const [draft, setDraft] = useState('')

  const add = () => {
    const trimmed = draft.trim()
    if (!trimmed) return
    onChange([...values, trimmed])
    setDraft('')
  }

  return (
    <div>
      <label className={labelCls}>{label}</label>
      <div className="flex flex-wrap gap-2 mb-2">
        {values.map((val, idx) => (
          <span
            key={`${val}-${idx}`}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-medium"
          >
            <span>{val}</span>
            <button
              type="button"
              onClick={() => onChange(values.filter((_, i) => i !== idx))}
              className="hover:text-destructive transition-colors"
              aria-label={`Remove ${val}`}
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          className={inputCls}
          placeholder={placeholder}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
          }}
        />
        <Button type="button" variant="outline" size="sm" className="h-10 px-4 flex-shrink-0" onClick={add}>
          <Plus className="h-4 w-4 mr-1" /> Add
        </Button>
      </div>
    </div>
  )
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastNotice[]
  onDismiss: (id: string) => void
}) {
  if (toasts.length === 0) return null
  return (
    <div className="fixed bottom-24 right-4 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex items-center justify-between gap-3 rounded-xl border border-border/60 bg-card/95 backdrop-blur-xl px-4 py-3 shadow-2xl text-sm animate-slide-up"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0" />
            <span className="truncate font-medium">{t.message}</span>
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {t.undo && (
              <button
                type="button"
                onClick={() => {
                  t.undo?.()
                  onDismiss(t.id)
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-primary/15 text-primary hover:bg-primary/25 text-xs font-semibold transition-colors"
              >
                <Undo2 className="h-3 w-3" /> Undo
              </button>
            )}
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              className="text-muted-foreground hover:text-foreground p-1"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}

export interface PaletteCommand {
  id: string
  label: string
  category: string
  run: () => void
}

export function CommandPalette({
  open,
  onClose,
  commands,
}: {
  open: boolean
  onClose: () => void
  commands: PaletteCommand[]
}) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(0)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commands
    return commands.filter(
      (c) => c.label.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)
    )
  }, [commands, query])

  useEffect(() => {
    if (!open) {
      setQuery('')
      setSelected(0)
    }
  }, [open])

  useEffect(() => {
    setSelected(0)
  }, [query])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-[14vh] px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-border/60 bg-card/95 backdrop-blur-xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Quick command palette"
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border/50">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setSelected((s) => (filtered.length ? (s + 1) % filtered.length : 0))
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault()
                setSelected((s) => (filtered.length ? (s - 1 + filtered.length) % filtered.length : 0))
              }
              if (e.key === 'Enter' && filtered[selected]) {
                filtered[selected].run()
                onClose()
              }
            }}
            placeholder="Jump to section or run action…"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground/70"
          />
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
            ESC
          </kbd>
        </div>
        <div className="max-h-72 overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <p className="text-xs text-muted-foreground text-center py-6">No matching commands.</p>
          ) : (
            filtered.map((cmd, idx) => (
              <button
                key={cmd.id}
                type="button"
                onMouseEnter={() => setSelected(idx)}
                onClick={() => {
                  cmd.run()
                  onClose()
                }}
                className={cn(
                  'w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left text-sm transition-colors',
                  idx === selected ? 'bg-primary text-primary-foreground' : 'hover:bg-muted/70'
                )}
              >
                <span className="font-medium flex items-center gap-2">
                  <Command className="h-3.5 w-3.5 opacity-70" />
                  {cmd.label}
                </span>
                <span
                  className={cn(
                    'text-[11px] font-mono',
                    idx === selected ? 'text-primary-foreground/80' : 'text-muted-foreground'
                  )}
                >
                  {cmd.category}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
