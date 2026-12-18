import React, { useRef, useCallback } from 'react'
import { cn } from '@/lib/utils'

interface TiltCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode
  className?: string
  spotlightColor?: string
  enableSpotlight?: boolean
}

export function TiltCard({
  children,
  className,
  spotlightColor = 'hsl(var(--primary) / 0.16)',
  enableSpotlight = true,
  ...props
}: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const spotRef = useRef<HTMLDivElement>(null)

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!cardRef.current || !spotRef.current || !enableSpotlight) return
      const lighting = getComputedStyle(cardRef.current).getPropertyValue('--cursor-lighting').trim()
      if (lighting === '0') {
        spotRef.current.style.opacity = '0'
        return
      }
      const rect = cardRef.current.getBoundingClientRect()
      spotRef.current.style.setProperty('--spot-x', `${e.clientX - rect.left}px`)
      spotRef.current.style.setProperty('--spot-y', `${e.clientY - rect.top}px`)
      spotRef.current.style.opacity = '1'
    },
    [enableSpotlight]
  )

  const handleMouseLeave = useCallback(() => {
    if (spotRef.current) {
      spotRef.current.style.opacity = '0'
    }
  }, [])

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn(
        'relative overflow-hidden rounded-[var(--card-radius,1rem)] border-border/[var(--border-alpha,0.55)] shadow-[var(--card-shadow)] transition-colors duration-300 hover:border-primary/35',
        className
      )}
      {...props}
    >
      {enableSpotlight && (
        <div
          ref={spotRef}
          className="pointer-events-none absolute -inset-px rounded-[inherit] transition-opacity duration-300 z-10"
          style={{
            opacity: 0,
            background: `radial-gradient(400px circle at var(--spot-x, 50%) var(--spot-y, 50%), ${spotlightColor}, transparent 70%)`,
          }}
          aria-hidden="true"
        />
      )}
      {children}
    </div>
  )
}
