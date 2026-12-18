import { useState } from 'react'
import {
  Mail, Phone, Linkedin, Github, Send, CheckCircle, AlertCircle, Loader2, MapPin, Copy, Check,
} from 'lucide-react'
import { useForm, ValidationError } from '@formspree/react'
import { Button } from './ui/Button'
import { Card, CardContent } from './ui/Card'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/utils'
import { useContent } from '@/context/ContentContext'

export function Contact() {
  const { contact, sections } = useContent()
  const [formKey, setFormKey] = useState(0)
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const prefersReduced = useReducedMotion()

  const copyValue = (key: string, val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {})
    setCopiedKey(key)
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800)
  }

  const contactInfo = [
    {
      icon: Mail,
      label: 'Email',
      value: contact.email,
      href: `mailto:${contact.email}`,
      copyable: true,
      color: 'text-rose-500',
      bg: 'bg-rose-500/10',
    },
    {
      icon: Phone,
      label: 'Phone',
      value: contact.phone,
      href: `tel:${contact.phone.replace(/\s/g, '')}`,
      copyable: true,
      color: 'text-emerald-500',
      bg: 'bg-emerald-500/10',
    },
    {
      icon: Linkedin,
      label: 'LinkedIn',
      value: contact.linkedin,
      href: contact.linkedin.startsWith('http') ? contact.linkedin : `https://${contact.linkedin}`,
      copyable: false,
      color: 'text-orange-500',
      bg: 'bg-orange-500/10',
    },
    {
      icon: Github,
      label: 'GitHub',
      value: contact.github,
      href: contact.github.startsWith('http') ? contact.github : `https://${contact.github}`,
      copyable: false,
      color: 'text-pink-500',
      bg: 'bg-pink-500/10',
    },
    {
      icon: MapPin,
      label: 'Location',
      value: contact.location,
      href: undefined,
      copyable: false,
      color: 'text-amber-500',
      bg: 'bg-amber-500/10',
    },
  ]

  return (
    <section id="contact" className="py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
          className="text-center mb-14"
        >
          <h2 className="text-4xl md:text-5xl font-bold tracking-[-0.025em] text-foreground mb-4">
            Get in Touch
          </h2>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {sections.contactSubtitle}
          </p>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-12 items-start">

          {/* Contact Info */}
          <div className="space-y-4">
            <h3 className="text-2xl font-bold tracking-tight mb-5">Contact Details</h3>
            {contactInfo.map((info) => (
              <Card
                key={info.label}
                className="group hover:-translate-y-0.5 transition-[transform,box-shadow] duration-200 hover:shadow-md hover:shadow-primary/5"
              >
                <CardContent className="p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className={cn('h-11 w-11 rounded-xl flex items-center justify-center flex-shrink-0', info.bg)}>
                      <info.icon className={cn('h-5 w-5', info.color)} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground font-medium mb-0.5">{info.label}</p>
                      {info.href ? (
                        <a
                          href={info.href}
                          target={info.href.startsWith('http') ? '_blank' : undefined}
                          rel={info.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                          className="text-sm font-semibold text-foreground hover:text-primary transition-colors truncate block"
                        >
                          {info.value}
                        </a>
                      ) : (
                        <p className="text-sm font-semibold text-foreground truncate">{info.value}</p>
                      )}
                    </div>
                  </div>
                  {info.copyable && (
                    <button
                      type="button"
                      onClick={() => copyValue(info.label, info.value)}
                      className="flex-shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-muted/60 hover:bg-primary/10 hover:text-primary text-muted-foreground transition-colors"
                      aria-label={`Copy ${info.label}`}
                    >
                      {copiedKey === info.label ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                          <span className="text-emerald-500">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  )}
                </CardContent>
              </Card>
            ))}

            {sections.contactResponseText && (
              <div className="mt-8 p-6 rounded-2xl bg-card/80 backdrop-blur-xl border border-border/50">
                <p className="text-sm font-semibold mb-2 text-foreground">{sections.contactResponseTitle}</p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {sections.contactResponseText}
                </p>
              </div>
            )}
          </div>

          {/* Contact Form */}
          <Card className="shadow-xl shadow-black/5">
            <CardContent className="p-6 sm:p-8">
              <h3 className="text-2xl font-bold tracking-tight mb-6">Send a Message</h3>
              <ContactForm
                key={formKey}
                formspreeId={sections.formspreeId || 'mkjrrbka'}
                onReset={() => setFormKey((k) => k + 1)}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  )
}

function ContactForm({ formspreeId, onReset }: { formspreeId: string; onReset: () => void }) {
  const [state, handleSubmit] = useForm(formspreeId)

  if (state.submitting) {
    return (
      <div className="py-12 text-center">
        <Loader2 className="h-14 w-14 text-primary mx-auto mb-4 animate-spin" />
        <p className="text-muted-foreground">Sending message…</p>
      </div>
    )
  }

  if (state.succeeded) {
    return (
      <div className="text-center py-12">
        <CheckCircle className="h-14 w-14 text-emerald-500 mx-auto mb-4" />
        <h4 className="text-xl font-bold mb-2">Message Sent</h4>
        <p className="text-muted-foreground mb-6">
          Message sent. I will reply by email soon.
        </p>
        <Button variant="outline" onClick={onReset}>
          Send Another Message
        </Button>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor="contact-name" className="block text-sm font-medium mb-1.5">
            Full Name <span className="text-red-500">*</span>
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            className="w-full px-4 py-3 rounded-xl border bg-background text-foreground placeholder:text-muted-foreground/60 text-base sm:text-sm transition-[border-color,box-shadow] duration-200 outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50"
          />
          <ValidationError field="name" errors={state.errors} />
        </div>

        <div>
          <label htmlFor="contact-email" className="block text-sm font-medium mb-1.5">
            Email Address <span className="text-red-500">*</span>
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className="w-full px-4 py-3 rounded-xl border bg-background text-foreground placeholder:text-muted-foreground/60 text-base sm:text-sm transition-[border-color,box-shadow] duration-200 outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50"
          />
          <ValidationError field="email" errors={state.errors} />
        </div>
      </div>

      <div>
        <label htmlFor="contact-subject" className="block text-sm font-medium mb-1.5">
          Subject <span className="text-red-500">*</span>
        </label>
        <input
          id="contact-subject"
          name="subject"
          type="text"
          required
          className="w-full px-4 py-3 rounded-xl border bg-background text-foreground placeholder:text-muted-foreground/60 text-base sm:text-sm transition-[border-color,box-shadow] duration-200 outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50"
        />
        <ValidationError field="subject" errors={state.errors} />
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-sm font-medium mb-1.5">
          Message <span className="text-red-500">*</span>
        </label>
        <textarea
          id="contact-message"
          name="message"
          rows={5}
          required
          className="w-full px-4 py-3 rounded-xl border bg-background text-foreground placeholder:text-muted-foreground/60 text-base sm:text-sm transition-[border-color,box-shadow] duration-200 outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 resize-none"
        />
        <ValidationError field="message" errors={state.errors} />
      </div>

      {state.errors && Array.isArray(state.errors) && state.errors.length > 0 && (
        <div className="p-4 rounded-xl border border-red-500/30 bg-red-500/10 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm text-red-600 dark:text-red-400 font-medium">
              Check the highlighted fields and try again:
            </p>
            <ul className="text-sm text-red-600 dark:text-red-400 mt-1 list-disc list-inside">
              {state.errors.map((error, index) => (
                <li key={index}>{error.message}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <Button
        type="submit"
        variant="default"
        size="lg"
        className="w-full group"
        disabled={state.submitting}
      >
        <Send className="mr-2 h-5 w-5 group-hover:translate-x-0.5 transition-transform" />
        Send Message
      </Button>

      <p className="text-xs text-muted-foreground text-center">
        Sent directly to my inbox. No newsletter or third-party sharing.
      </p>
    </form>
  )
}
