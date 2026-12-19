import { randomBytes, scryptSync } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

export function generateDraftSecuritySecrets(): {
  sessionSecret: string
  adminToken: string
} {
  const sessionSecret = randomBytes(32).toString('hex')
  const adminToken = randomBytes(24).toString('base64url')
  return { sessionSecret, adminToken }
}

export function createScryptPasswordHash(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, Buffer.from(salt, 'hex'), 64).toString('hex')
  return `scrypt$${salt}$${hash}`
}

/**
 * Safely writes/updates `.env.local` (ignored by Git) in local non-Vercel environments
 * and loads values immediately into `process.env`.
 */
export function writeLocalEnvOverrides(updates: Record<string, string>): void {
  if (process.env.VERCEL) {
    throw new Error('Cannot write .env.local inside Vercel serverless runtime')
  }
  const envPath = path.resolve(process.cwd(), '.env.local')
  const lines = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8').split(/\r?\n/) : []
  const remaining = new Map(Object.entries(updates))
  const outLines: string[] = []

  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) {
      outLines.push(line)
      continue
    }
    const eq = trimmed.indexOf('=')
    if (eq <= 0) {
      outLines.push(line)
      continue
    }
    const key = trimmed.slice(0, eq).trim()
    if (remaining.has(key)) {
      const val = remaining.get(key)!
      outLines.push(`${key}=${val}`)
      remaining.delete(key)
    } else {
      outLines.push(line)
    }
  }

  for (const [k, v] of remaining.entries()) {
    outLines.push(`${k}=${v}`)
  }

  fs.writeFileSync(envPath, `${outLines.filter((l, i, arr) => i < arr.length - 1 || l !== '').join('\n')}\n`, 'utf8')

  for (const [k, v] of Object.entries(updates)) {
    process.env[k] = v
  }
}
