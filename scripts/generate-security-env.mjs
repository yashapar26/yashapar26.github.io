/**
 * Generates production-ready salted scrypt password hashes, dedicated session signing keys,
 * and RFC 6238 Base32 TOTP secrets using Node's built-in crypto module (zero dependencies).
 *
 * Usage:
 *   node scripts/generate-security-env.mjs "YourStrongPassphrase!"
 */
import { randomBytes, scryptSync } from 'node:crypto'
import readline from 'node:readline'

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

function generateBase32Secret(byteLen = 20) {
  const bytes = randomBytes(byteLen)
  let bits = 0
  let value = 0
  let out = ''
  for (const byte of bytes) {
    value = (value << 8) | byte
    bits += 8
    while (bits >= 5) {
      out += BASE32[(value >>> (bits - 5)) & 31]
      bits -= 5
    }
  }
  if (bits > 0) out += BASE32[(value << (5 - bits)) & 31]
  return out
}

function printEnv(password) {
  const clean = String(password || '').trim()
  if (clean.length < 6 || clean.length > 20) {
    console.error('Error: Passcode must be 6 to 20 characters long.')
    process.exit(1)
  }
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(clean, Buffer.from(salt, 'hex'), 64).toString('hex')
  const sessionSecret = randomBytes(32).toString('hex')
  const totpSecret = generateBase32Secret(20)
  const adminToken = randomBytes(24).toString('base64url')
  const otpAuthUri = `otpauth://totp/YashAparPortfolio:admin?secret=${totpSecret}&issuer=YashAparPortfolio`

  console.log('\n=== Copy into Vercel Project Settings -> Environment Variables ===\n')
  console.log(`ADMIN_EMAIL=yash.apar@aecc.ac.in`)
  console.log(`ADMIN_PASSWORD_HASH=scrypt$${salt}$${hash}`)
  console.log(`ADMIN_SESSION_SECRET=${sessionSecret}`)
  console.log(`ADMIN_TOTP_SECRET=${totpSecret}`)
  console.log(`CONTENT_ADMIN_TOKEN=${adminToken}`)
  console.log('\n=== Authenticator App QR / Setup URI ===\n')
  console.log(otpAuthUri)
  console.log('\nNever commit these values to Git.\n')
}

const argPass = process.argv[2]
if (argPass) {
  printEnv(argPass)
} else {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  rl.question('Enter new strong Admin passcode (6 to 20 chars): ', (ans) => {
    rl.close()
    printEnv(ans)
  })
}
