import { cn } from '@/lib/utils'

interface BorderBeamProps {
  className?: string
  duration?: number
}

export function BorderBeam({
  className,
  duration = 6,
}: BorderBeamProps) {
  return (
    <div
      className={cn(
        'pointer-events-none absolute -inset-[1.5px] rounded-[inherit] overflow-hidden z-0 select-none',
        className
      )}
      aria-hidden="true"
    >
      <div
        className="absolute inset-[-150%] animate-spin-slow bg-[conic-gradient(from_0deg,transparent_0_300deg,hsl(var(--primary)/0.6)_335deg,hsl(var(--accent)/0.95)_360deg)]"
        style={{ animationDuration: `${duration}s` }}
      />
    </div>
  )
}
