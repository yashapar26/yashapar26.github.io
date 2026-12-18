import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Generate deterministic ids for components
export function generateId(): string {
  return Math.random().toString(36).substring(2, 9)
}

// Format dates for display
export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

// Truncate text with ellipsis
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength) + '...'
}

// Get initial from name
export function getInitials(name: string): string {
  return name
    .split(' ')
    .map(word => word.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

// Check if URL is external
export function isExternalUrl(url: string): boolean {
  return url.startsWith('http://') || url.startsWith('https://')
}

export function isSafeMediaOrLinkUrl(url: string | undefined): boolean {
  if (!url) return false
  const cleaned = url.trim().replace(/[\u0000-\u001F\u007F]/g, '')
  if (!cleaned) return false
  if (cleaned.startsWith('/') && !cleaned.startsWith('//') && !cleaned.includes('..')) return true
  const lower = cleaned.toLowerCase()
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:text/html') ||
    lower.startsWith('data:image/svg+xml')
  ) {
    return false
  }
  if (
    lower.startsWith('https://') ||
    lower.startsWith('http://localhost') ||
    lower.startsWith('http://127.0.0.1') ||
    /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(cleaned) ||
    /^data:application\/pdf;base64,[A-Za-z0-9+/=]+$/i.test(cleaned)
  ) {
    return true
  }
  return false
}

/**
 * Inspects file magic bytes to verify genuine PNG, JPEG, WebP, GIF, or PDF content.
 * Blocks disguised executables or script-capable SVG uploads.
 */
export async function verifyUploadedFileSignature(
  file: File,
  kind: 'image' | 'pdf'
): Promise<{ ok: true } | { ok: false; error: string }> {
  const buf = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  if (kind === 'pdf') {
    if (file.type && file.type !== 'application/pdf') {
      return { ok: false, error: 'Only PDF files are permitted.' }
    }
    const isPdfSig =
      buf.length >= 5 &&
      buf[0] === 0x25 && // %
      buf[1] === 0x50 && // P
      buf[2] === 0x44 && // D
      buf[3] === 0x46 && // F
      buf[4] === 0x2d // -
    return isPdfSig ? { ok: true } : { ok: false, error: 'File content does not match a valid PDF header (%PDF-).' }
  }

  if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
    return {
      ok: false,
      error: 'SVG uploads are blocked for XSS protection. Please upload PNG, JPG, or WebP.',
    }
  }
  if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type)) {
    return { ok: false, error: 'Allowed image formats: PNG, JPG, WebP, or GIF.' }
  }

  const isPng = buf.length >= 4 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47
  const isJpg = buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff
  const isGif = buf.length >= 4 && buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38
  const isWebp =
    buf.length >= 12 &&
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 && // RIFF
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50 // WEBP

  if (!isPng && !isJpg && !isGif && !isWebp) {
    return { ok: false, error: 'Image binary header failed verification (invalid PNG/JPG/WebP/GIF).' }
  }
  return { ok: true }
}
