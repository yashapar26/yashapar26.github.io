import {
  hasDangerousPrototypeKey,
  sanitizeSafeUrl,
  stripDangerousKeys,
} from './security.js'

const MAX_ITEMS_PER_COLLECTION = 120
const MAX_STRING_LEN = 5000

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v)
}

function checkBoundedString(val: unknown, label: string, maxLen = MAX_STRING_LEN): string | null {
  if (val === undefined) return null
  if (typeof val !== 'string') return `${label} must be a string`
  if (val.length > maxLen) return `${label} exceeds ${maxLen} characters`
  return null
}

function validateUrlField(
  obj: Record<string, unknown>,
  field: string,
  label: string,
  opts: Parameters<typeof sanitizeSafeUrl>[1]
): string | null {
  const raw = obj[field]
  if (raw === undefined || raw === '') return null
  const checked = sanitizeSafeUrl(raw, opts)
  if (!checked.ok) return `${label}: ${checked.error}`
  obj[field] = checked.value
  return null
}

function validateSocialHandleOrUrl(
  obj: Record<string, unknown>,
  field: string,
  label: string
): string | null {
  const raw = obj[field]
  if (raw === undefined || raw === '') return null
  if (typeof raw !== 'string') return `${label} must be a string`
  const trimmed = raw.trim().replace(/[\u0000-\u001F\u007F]/g, '')
  if (!trimmed) {
    obj[field] = ''
    return null
  }
  // Allow bare hostname/handle paths such as "linkedin.com/in/yashapar" or "github.com/rajkumar70"
  if (!trimmed.includes(':') && /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s<>"]*)?$/i.test(trimmed)) {
    const check = sanitizeSafeUrl(`https://${trimmed}`, { allowEmpty: false })
    if (!check.ok) return `${label}: ${check.error}`
    obj[field] = trimmed
    return null
  }
  const checked = sanitizeSafeUrl(trimmed, { allowEmpty: true })
  if (!checked.ok) return `${label}: ${checked.error}`
  obj[field] = checked.value
  return null
}

/**
 * Validates and sanitizes `/api/content` payloads against prototype pollution,
 * oversized arrays/fields, and executable URI injection (`javascript:`, raw SVG XSS, etc.).
 */
export function validateAndSanitizeContent(
  input: unknown
): { ok: true; value: Record<string, unknown> } | { ok: false; error: string } {
  if (!isPlainObject(input)) {
    return { ok: false, error: 'Payload must be a JSON object' }
  }
  if (hasDangerousPrototypeKey(input)) {
    return { ok: false, error: 'Forbidden prototype key detected in payload' }
  }

  const clean = stripDangerousKeys(input)

  for (const col of ['projects', 'skills', 'certifications', 'education'] as const) {
    const arr = clean[col]
    if (!Array.isArray(arr)) {
      return { ok: false, error: `Missing or invalid '${col}' array` }
    }
    if (arr.length > MAX_ITEMS_PER_COLLECTION) {
      return { ok: false, error: `'${col}' exceeds ${MAX_ITEMS_PER_COLLECTION} items limit` }
    }
  }

  // Validate projects
  for (let i = 0; i < (clean.projects as unknown[]).length; i++) {
    const item = (clean.projects as unknown[])[i]
    if (!isPlainObject(item)) return { ok: false, error: `projects[${i}] must be an object` }
    const err =
      checkBoundedString(item.id, `projects[${i}].id`, 128) ||
      checkBoundedString(item.title, `projects[${i}].title`, 240) ||
      checkBoundedString(item.description, `projects[${i}].description`, 4000) ||
      validateUrlField(item, 'imageUrl', `projects[${i}].imageUrl`, {
        allowRelative: true,
        allowEmpty: true,
        allowDataImage: true,
        maxDataLength: 1_300_000,
      }) ||
      validateUrlField(item, 'githubUrl', `projects[${i}].githubUrl`, {
        allowEmpty: true,
        allowRelative: true,
      }) ||
      validateUrlField(item, 'liveUrl', `projects[${i}].liveUrl`, {
        allowEmpty: true,
        allowRelative: true,
      })
    if (err) return { ok: false, error: err }
  }

  // Validate certifications
  for (let i = 0; i < (clean.certifications as unknown[]).length; i++) {
    const item = (clean.certifications as unknown[])[i]
    if (!isPlainObject(item)) return { ok: false, error: `certifications[${i}] must be an object` }
    const err =
      checkBoundedString(item.id, `certifications[${i}].id`, 128) ||
      checkBoundedString(item.title, `certifications[${i}].title`, 240) ||
      validateUrlField(item, 'verifyUrl', `certifications[${i}].verifyUrl`, {
        allowEmpty: true,
        allowRelative: true,
      })
    if (err) return { ok: false, error: err }
  }

  // Validate profile photo & links
  if (clean.profile !== undefined) {
    if (!isPlainObject(clean.profile)) return { ok: false, error: 'profile must be an object' }
    const err =
      checkBoundedString(clean.profile.name, 'profile.name', 160) ||
      checkBoundedString(clean.profile.title, 'profile.title', 200) ||
      validateUrlField(clean.profile, 'photo', 'profile.photo', {
        allowRelative: true,
        allowEmpty: true,
        allowDataImage: true,
        maxDataLength: 1_300_000,
      })
    if (err) return { ok: false, error: err }
  }

  // Validate contact URLs
  if (clean.contact !== undefined) {
    if (!isPlainObject(clean.contact)) return { ok: false, error: 'contact must be an object' }
    const err =
      checkBoundedString(clean.contact.email, 'contact.email', 240) ||
      validateSocialHandleOrUrl(clean.contact, 'linkedin', 'contact.linkedin') ||
      validateSocialHandleOrUrl(clean.contact, 'github', 'contact.github')
    if (err) return { ok: false, error: err }
  }

  // Validate custom resume PDF URI or relative path
  if (clean.resumeFile !== undefined && clean.resumeFile !== '') {
    const checked = sanitizeSafeUrl(clean.resumeFile, {
      allowRelative: true,
      allowEmpty: true,
      allowDataPdf: true,
      maxDataLength: 3_000_000,
    })
    if (!checked.ok) return { ok: false, error: `resumeFile: ${checked.error}` }
    clean.resumeFile = checked.value
  }

  // Validate Formspree ID if configured
  if (isPlainObject(clean.sections) && clean.sections.formspreeId !== undefined) {
    const fid = String(clean.sections.formspreeId || '').trim()
    if (fid && !/^[a-zA-Z0-9_-]{3,40}$/.test(fid)) {
      return { ok: false, error: 'sections.formspreeId must be a valid alphanumeric ID' }
    }
    clean.sections.formspreeId = fid
  }

  return { ok: true, value: clean }
}
