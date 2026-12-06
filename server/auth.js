import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { queryOne } from './db.js'

const COOKIE_NAME = 'everline_session'
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000

function getSessionSecret() {
  if (process.env.SESSION_SECRET) {
    return process.env.SESSION_SECRET
  }
  const dataDir = path.resolve(process.cwd(), 'data')
  fs.mkdirSync(dataDir, { recursive: true })
  const secretFile = path.join(dataDir, '.session-secret')
  if (fs.existsSync(secretFile)) {
    return fs.readFileSync(secretFile, 'utf8').trim()
  }
  const secret = crypto.randomBytes(32).toString('hex')
  fs.writeFileSync(secretFile, secret, { encoding: 'utf8', mode: 0o600 })
  return secret
}

const SECRET = getSessionSecret()

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

export function verifyPassword(password, storedHash) {
  const [salt, originalHex] = String(storedHash).split(':')
  if (!salt || !originalHex) return false
  const derived = crypto.scryptSync(password, salt, 64)
  const original = Buffer.from(originalHex, 'hex')
  if (derived.length !== original.length) return false
  return crypto.timingSafeEqual(derived, original)
}

function signPayload(payloadB64) {
  return crypto
    .createHmac('sha256', SECRET)
    .update(payloadB64)
    .digest('base64url')
}

export function createSessionToken(userId) {
  const payload = {
    uid: userId,
    exp: Date.now() + SESSION_TTL_MS,
  }
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = signPayload(payloadB64)
  return `${payloadB64}.${sig}`
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null
  const [payloadB64, sig] = token.split('.')
  if (!payloadB64 || !sig) return null

  const expectedSig = signPayload(payloadB64)
  const sigBuf = Buffer.from(sig)
  const expBuf = Buffer.from(expectedSig)
  if (sigBuf.length !== expBuf.length) return null
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    )
    if (!parsed?.uid || !parsed?.exp || parsed.exp < Date.now()) {
      return null
    }
    return parsed.uid
  } catch {
    return null
  }
}

export function parseCookies(req) {
  const header = req.headers.cookie || ''
  const out = {}
  for (const part of header.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx).trim()
    const val = part.slice(idx + 1).trim()
    if (key) out[key] = decodeURIComponent(val)
  }
  return out
}

export function setSessionCookie(res, req, token) {
  const isSecure =
    req.secure || req.headers['x-forwarded-proto'] === 'https'
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(isSecure),
    path: '/',
    maxAge: SESSION_TTL_MS,
  })
}

export function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, { path: '/' })
}

export function attachOptionalUser(req, _res, next) {
  const cookies = parseCookies(req)
  const token = cookies[COOKIE_NAME]
  const userId = verifySessionToken(token)
  if (userId) {
    const user = queryOne(
      `SELECT id, username, daily_goal, reminder_time, reminders_enabled, freeze_tokens, avatar_url, bio, privacy, created_at
       FROM users
       WHERE id = ? `,
      [userId]
    )
    if (user) req.user = user
  }
  next()
}

export function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' })
  }
  return next()
}
