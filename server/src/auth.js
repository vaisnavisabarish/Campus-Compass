import crypto from 'node:crypto'
import { config } from './config.js'
import { query } from './db.js'

export const hmac = (value) => crypto.createHmac('sha256', config.pepper).update(String(value)).digest('hex')
export const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex')
export const normEmail = (e) => String(e || '').trim().toLowerCase()
export class ApiError extends Error {
  constructor(status, error, message, extra = {}) { super(message); this.status = status; this.error = error; this.extra = extra }
}

export async function createSession(userId) {
  const token = crypto.randomBytes(32).toString('base64url')
  await query(`INSERT INTO sessions(token_hash,user_id,expires_at) VALUES($1,$2, now() + ($3 || ' days')::interval)`, [sha256(token), userId, String(config.sessionDays)])
  return token
}

async function load(req) {
  const h = req.headers.authorization || ''
  const token = h.startsWith('Bearer ') ? h.slice(7).trim() : ''
  if (!token) return null
  const { rows } = await query(
    `SELECT u.id, u.handle, u.college, u.onboarded FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now()`, [sha256(token)])
  return rows[0] ? { ...rows[0], token } : null
}
export const optionalAuth = async (req, _res, next) => { req.user = await load(req); next() }
export const requireAuth = async (req, _res, next) => {
  req.user = await load(req)
  if (!req.user) throw new ApiError(401, 'unauthorized', 'Please sign in first.')
  next()
}
export const requireOnboarded = async (req, res, next) => {
  await requireAuth(req, res, () => {})
  if (!req.user.onboarded) throw new ApiError(403, 'not_onboarded', 'Finish setting up your profile first.')
  next()
}
export const publicUser = (u) => ({ handle: u.handle, college: u.college, onboarded: u.onboarded })
