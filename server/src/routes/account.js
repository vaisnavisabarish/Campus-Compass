import crypto from 'node:crypto'
import { Router } from 'express'
import { config } from '../config.js'
import { query, tx } from '../db.js'
import { ApiError, createSession, hmac, normEmail, publicUser, requireAuth, sha256 } from '../auth.js'
import { authLimiter } from '../limits.js'
import { isValidHandleShape, wheelCandidates } from '../services/handles.js'
import { credit } from '../services/rewards.js'
import { sendOtp } from '../services/mailer.js'
import { getWallet } from '../services/rewards.js'

const r = Router()
const EMAIL = /^[^\s@]+@([^\s@]+\.[^\s@]+)$/

r.get('/colleges', async (_q, res) => {
  const { rows } = await query(`SELECT name FROM colleges ORDER BY (name='Other'), name`)
  res.json({ colleges: rows.map((x) => x.name) })
})

r.post('/auth/request-otp', authLimiter, async (req, res) => {
  const email = normEmail(req.body?.email)
  const m = email.match(EMAIL)
  if (!m) throw new ApiError(400, 'invalid_email', 'Enter a valid college email address.')
  const domain = m[1]
  if (config.enforceCollegeEmail && !config.demoMode && !config.allowedEmailSuffixes.some((s) => domain.endsWith(s)))
    throw new ApiError(400, 'not_college_email', 'Please use your college email address (for example name@college.edu or name@college.ac.in).')
  const otp = String(crypto.randomInt(0, 1000000)).padStart(6, '0')
  await query(
    `INSERT INTO otps(email_hash,code_hash,expires_at,attempts) VALUES($1,$2, now() + ($3 || ' minutes')::interval, 0)
     ON CONFLICT (email_hash) DO UPDATE SET code_hash=$2, expires_at=EXCLUDED.expires_at, attempts=0`, [hmac(email), sha256(otp), String(config.otp.minutes)])
  await sendOtp(email, otp)
  res.json({ ok: true, ...(config.demoMode ? { devOtp: otp } : {}) })
})

r.post('/auth/verify-otp', authLimiter, async (req, res) => {
  const email = normEmail(req.body?.email), otp = String(req.body?.otp || '').trim()
  const eh = hmac(email)
  const { rows } = await query('SELECT code_hash, expires_at, attempts FROM otps WHERE email_hash=$1', [eh])
  const row = rows[0]
  if (!row || row.expires_at < new Date()) throw new ApiError(400, 'otp_expired', 'That code has expired. Request a new one.')
  if (row.attempts >= config.otp.maxAttempts) throw new ApiError(429, 'otp_locked', 'Too many wrong attempts. Request a new code.')
  if (sha256(otp) !== row.code_hash) {
    await query('UPDATE otps SET attempts = attempts + 1 WHERE email_hash=$1', [eh])
    throw new ApiError(400, 'otp_invalid', 'That code is not right.')
  }
  await query('DELETE FROM otps WHERE email_hash=$1', [eh])
  const domain = email.split('@')[1]
  const { rows: u } = await query(
    `INSERT INTO users(email_hash,email_domain) VALUES($1,$2) ON CONFLICT (email_hash) DO UPDATE SET email_domain=EXCLUDED.email_domain
     RETURNING id, handle, college, onboarded`, [eh, domain])
  const token = await createSession(u[0].id)
  res.json({ token, isNew: !u[0].onboarded, user: publicUser(u[0]) })
})

r.post('/auth/logout', requireAuth, async (req, res) => {
  await query('DELETE FROM sessions WHERE token_hash=$1', [sha256(req.user.token)])
  res.json({ ok: true })
})

async function summary(userId) {
  const { rows } = await query('SELECT id, handle, college, onboarded FROM users WHERE id=$1', [userId])
  const w = await getWallet(userId, 0)
  const { rows: s } = await query(`SELECT (SELECT count(*) FROM recommendations WHERE user_id=$1) AS recs, (SELECT count(*) FROM reviews WHERE user_id=$1) AS reviews`, [userId])
  return { user: { ...publicUser(rows[0]), gameKey: hmac(`game|${userId}`).slice(0, 16) }, wallet: { balance: w.balance, coins: w.coins, points: w.points, rupees: w.rupees, lifetimeEarned: w.lifetimeEarned }, stats: { recommendations: s[0].recs, reviews: s[0].reviews } }
}
r.get('/me', requireAuth, async (req, res) => res.json(await summary(req.user.id)))

r.get('/handles/wheel', requireAuth, async (_q, res) => res.json({ candidates: await wheelCandidates(8) }))

async function setHandle(client, userId, handle) {
  if (!isValidHandleShape(handle)) throw new ApiError(400, 'invalid_handle', 'Pick a name from the wheel.')
  try { await client.query('UPDATE users SET handle=$2 WHERE id=$1', [userId, handle]) }
  catch (e) { if (e.code === '23505') throw new ApiError(409, 'handle_taken', 'Someone just grabbed that name. Spin again!'); throw e }
}

r.post('/me/onboard', requireAuth, async (req, res) => {
  const college = String(req.body?.college || '').trim(), rollNo = String(req.body?.rollNo || '').trim().toUpperCase(), handle = String(req.body?.handle || '')
  if (req.user.onboarded) throw new ApiError(409, 'already_onboarded', 'You are already set up.')
  const { rows: c } = await query('SELECT 1 FROM colleges WHERE name=$1', [college])
  if (!c[0]) throw new ApiError(400, 'invalid_college', 'Choose your college from the list.')
  if (!/^[A-Z0-9][A-Z0-9\/\-_. ]{2,29}$/.test(rollNo)) throw new ApiError(400, 'invalid_roll_no', 'Enter your roll / enrolment number (3-30 letters, digits or - / _).')
  await tx(async (client) => {
    await setHandle(client, req.user.id, handle)
    try { await client.query('UPDATE users SET college=$2, roll_hash=$3, onboarded=true WHERE id=$1', [req.user.id, college, hmac(`${college}|${rollNo}`)]) }
    catch (e) { if (e.code === '23505') throw new ApiError(409, 'roll_no_taken', 'That roll number is already registered for this college.'); throw e }
    await credit(client, req.user.id, config.rewards.welcome, 'welcome', 'Welcome bonus')
  })
  res.json(await summary(req.user.id))
})

r.put('/me/handle', requireAuth, async (req, res) => {
  if (!req.user.onboarded) throw new ApiError(403, 'not_onboarded', 'Finish setting up your profile first.')
  await tx((client) => setHandle(client, req.user.id, String(req.body?.handle || '')))
  res.json({ user: (await summary(req.user.id)).user })
})
export default r
