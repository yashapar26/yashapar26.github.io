import * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Native Avatar implementation — no Radix UI dependency required.
 * Shows the image when available, falls back to the AvatarFallback slot.
 */

type ImageLoadingStatus = 'idle' | 'loading' | 'loaded' | 'error'

interface AvatarContextValue {
  status: ImageLoadingStatus
  setStatus: React.Dispatch<React.SetStateAction<ImageLoadingStatus>>
}

const AvatarContext = React.createContext<AvatarContextValue | undefined>(undefined)

function useAvatarContext() {
  const context = React.useContext(AvatarContext)
  if (!context) {
    throw new Error('Avatar components must be used within an Avatar')
  }
  return context
}

interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {}

const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ className, children, ...props }, ref) => {
    const [status, setStatus] = React.useState<ImageLoadingStatus>('idle')

    return (
      <AvatarContext.Provider value={{ status, setStatus }}>
        <div
          ref={ref}
          className={cn('relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full isolate', className)}
          {...props}
        >
          {children}
        </div>
      </AvatarContext.Provider>
    )
  }
)
Avatar.displayName = 'Avatar'

interface AvatarImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  onError?: React.ReactEventHandler<HTMLImageElement>
  onLoad?: React.ReactEventHandler<HTMLImageElement>
}

const AvatarImage = React.forwardRef<HTMLImageElement, AvatarImageProps>(
  ({ className, src, alt, onError, onLoad, ...props }, ref) => {
    const { status, setStatus } = useAvatarContext()

    React.useEffect(() => {
      if (!src) {
        setStatus('error')
        return
      }
      setStatus('loading')
    }, [src, setStatus])

    const handleLoad: React.ReactEventHandler<HTMLImageElement> = (e) => {
      setStatus('loaded')
      onLoad?.(e)
    }

    const handleError: React.ReactEventHandler<HTMLImageElement> = (e) => {
      setStatus('error')
      onError?.(e)
    }

    if (status === 'error' || !src) return null

    return (
      <img
        ref={ref}
        src={src}
        alt={alt}
        onLoad={handleLoad}
        onError={handleError}
        className={cn(
          'relative z-10 aspect-square h-full w-full object-cover',
          className
        )}
        {...props}
      />
    )
  }
)
AvatarImage.displayName = 'AvatarImage'

interface AvatarFallbackProps extends React.HTMLAttributes<HTMLDivElement> {}

const AvatarFallback = React.forwardRef<HTMLDivElement, AvatarFallbackProps>(
  ({ className, ...props }, ref) => {
    const { status } = useAvatarContext()

    if (status === 'loaded') return null

    return (
      <div
        ref={ref}
        className={cn(
          'absolute inset-0 flex h-full w-full items-center justify-center rounded-full bg-muted',
          className
        )}
        aria-hidden="true"
        {...props}
      />
    )
  }
)
AvatarFallback.displayName = 'AvatarFallback'

export { Avatar, AvatarImage, AvatarFallback }
