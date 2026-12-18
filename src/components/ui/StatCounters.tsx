import { useEffect, useState, useRef } from 'react'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import { useContent } from '@/context/ContentContext'

function CounterNumber({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [count, setCount] = useState(0)
  const ref = useRef<HTMLSpanElement>(null)
  const isInView = useInView(ref, { once: true, margin: '-50px' })

  useEffect(() => {
    if (!isInView) return

    let start = 0
    const duration = 1200
    const steps = 25
    const stepTime = duration / steps
    const increment = value / steps

    const timer = setInterval(() => {
      start += increment
      if (start >= value) {
        setCount(value)
        clearInterval(timer)
      } else {
        setCount(Math.floor(start))
      }
    }, stepTime)

    return () => clearInterval(timer)
  }, [isInView, value])

  return (
    <span
      ref={ref}
      className="font-extrabold text-3xl sm:text-4xl text-transparent bg-clip-text bg-gradient-to-r from-primary via-highlight to-accent font-mono tabular-nums"
    >
      {count}
      {suffix}
    </span>
  )
}

export function StatCounters() {
  const { about } = useContent()
  const prefersReduced = useReducedMotion()
  if (!about.stats || about.stats.length === 0) return null

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 p-6 sm:p-8 rounded-2xl bg-card/60 backdrop-blur-xl border border-border/50 shadow-xl mb-16">
      {about.stats.map((stat, idx) => (
        <motion.div
          key={stat.id}
          initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-50px' }}
          transition={{
            duration: 0.42,
            delay: prefersReduced ? 0 : idx * 0.04,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="text-center p-2 sm:p-3"
        >
          <CounterNumber value={stat.value} suffix={stat.suffix} />
          <h3 className="font-semibold text-sm text-foreground mt-1.5">{stat.label}</h3>
          {stat.sublabel && <p className="text-xs text-muted-foreground mt-0.5">{stat.sublabel}</p>}
        </motion.div>
      ))}
    </div>
  )
}
