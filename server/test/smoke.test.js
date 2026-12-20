process.env.RATE_LIMIT_OFF = '1'
process.env.DEMO_MODE = 'true'
process.env.ANTHROPIC_API_KEY = ''
import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const { createApp } = await import('../src/app.js')
const { pool } = await import('../src/db.js')
const { heuristics } = await import('../src/services/authenticity.js')
const dir = path.dirname(fileURLToPath(import.meta.url))
const run = Math.random().toString(36).slice(2, 8)
let server, base
const api = async (method, url, { token, body, form } = {}) => {
  const headers = {}
  if (token) headers.authorization = `Bearer ${token}`
  if (body) headers['content-type'] = 'application/json'
  const res = await fetch(base + url, { method, headers, body: form ?? (body ? JSON.stringify(body) : undefined) })
  return { status: res.status, json: await res.json().catch(() => null) }
}
const makeBill = (name, billNo, daysAgo = 1) => {
  const out = path.join(os.tmpdir(), `bill-${run}-${billNo}.png`)
  execFileSync('python3', [path.join(dir, 'make-bill.py'), name, out, '--bill-no', String(billNo), '--days-ago', String(daysAgo)])
  return out
}
const upload = (token, restaurantId, file) => {
  const form = new FormData()
  form.set('restaurantId', String(restaurantId))
  form.set('image', new Blob([fs.readFileSync(file)], { type: 'image/png' }), 'bill.png')
  return api('POST', '/api/proofs', { token, form })
}
async function signup(tag, college = 'Christ University') {
  const email = `${tag}-${run}@smoke.test`
  const otp = (await api('POST', '/api/auth/request-otp', { body: { email } })).json.devOtp
  const v = await api('POST', '/api/auth/verify-otp', { body: { email, otp } })
  const token = v.json.token
  const wheel = (await api('GET', '/api/handles/wheel', { token })).json.candidates
  const rollNo = `R${run}${tag}`.toUpperCase()
  const on = await api('POST', '/api/me/onboard', { token, body: { college, rollNo, handle: wheel[0] } })
  return { token, email, rollNo, handle: wheel[0], onboard: on, verify: v }
}
const REC_TEXT = 'The masala dosa was crisp and the potato filling had a good spicy kick. The filter coffee was strong, two items cost me around ninety rupees. Queue was short at 8 am.'
const REVIEW_TEXT = 'Tried the masala dosa after seeing this and it really was crisp with a spicy filling. Coffee was a little sweet for me but service was quick and the bill was about eighty rupees.'
let A, B, dosa, dishes
const created = []

before(async () => {
  server = createApp().listen(0)
  base = `http://127.0.0.1:${server.address().port}`
  const list = (await api('GET', '/api/restaurants?q=Dosa Docks')).json.items
  dosa = (await api('GET', `/api/restaurants/${list[0].id}`)).json
  dishes = dosa.dishes
})
after(async () => {
  await pool.query(`DELETE FROM users WHERE email_domain='smoke.test'`)
  for (const f of created) fs.rmSync(f, { force: true })
  await pool.end(); server.close()
})

test('auth + onboarding + spin wheel handle + welcome bonus', async () => {
  const bad = await api('POST', '/api/auth/verify-otp', { body: { email: `x-${run}@smoke.test`, otp: '000000' } })
  assert.equal(bad.status, 400)
  A = await signup('a')
  assert.equal(A.verify.json.isNew, true)
  assert.equal(A.onboard.status, 200)
  assert.equal(A.onboard.json.wallet.balance, 20)
  assert.match(A.onboard.json.user.handle, /^[A-Z][a-z]+[A-Z][a-z]+\d{2}$/)
  const dupRoll = await (async () => {
    const email = `dup-${run}@smoke.test`
    const otp = (await api('POST', '/api/auth/request-otp', { body: { email } })).json.devOtp
    const t = (await api('POST', '/api/auth/verify-otp', { body: { email, otp } })).json.token
    const w = (await api('GET', '/api/handles/wheel', { token: t })).json.candidates
    return api('POST', '/api/me/onboard', { token: t, body: { college: 'Christ University', rollNo: A.rollNo, handle: w[0] } })
  })()
  assert.equal(dupRoll.status, 409)
  const custom = await api('PUT', '/api/me/handle', { token: A.token, body: { handle: 'MyRealName' } })
  assert.equal(custom.status, 400)
  const re = (await api('GET', '/api/handles/wheel', { token: A.token })).json.candidates[1]
  assert.equal((await api('PUT', '/api/me/handle', { token: A.token, body: { handle: re } })).status, 200)
  A.handle = re
  assert.equal((await api('GET', '/api/me')).status, 401)
})

test('proof: matching bill verifies, wrong restaurant / old bill rejected, duplicate 409', async () => {
  const good = makeBill('Dosa Docks', `5${run.length}1${Date.now() % 1000}`); created.push(good)
  const r = await upload(A.token, dosa.id, good)
  assert.equal(r.status, 201, JSON.stringify(r.json))
  assert.equal(r.json.status, 'verified'); assert.equal(r.json.usable, true)
  assert.ok(r.json.extracted.total > 0); assert.ok(r.json.extracted.date)
  A.proof1 = r.json.proofId
  assert.equal((await upload(A.token, dosa.id, good)).status, 409)

  const wrong = makeBill('Momo Mantra', 777001); created.push(wrong)
  const w = await upload(A.token, dosa.id, wrong)
  assert.equal(w.status, 201); assert.equal(w.json.usable, false); assert.notEqual(w.json.status, 'verified')

  const old = makeBill('Dosa Docks', 888002, 40); created.push(old)
  const o = await upload(A.token, dosa.id, old)
  assert.equal(o.json.usable, false); assert.ok(o.json.issues.includes('bill_too_old'))

  const notImg = new FormData(); notImg.set('restaurantId', String(dosa.id)); notImg.set('image', new Blob(['hello world, not an image'], { type: 'image/png' }), 'x.png')
  assert.equal((await api('POST', '/api/proofs', { token: A.token, form: notImg })).status, 400)
})

test('authenticity detector passes real text, fails fake text', async () => {
  for (const t of ['good', 'Best food ever!!! must visit!!! call 9876543210', 'asdfgh qwerty', 'amazing amazing amazing food amazing'])
    assert.ok(heuristics({ text: t, rating: 5 }).score < 45, `should fail: ${t}`)
  assert.ok(heuristics({ text: REC_TEXT, rating: 5, dishNames: ['Masala Dosa'] }).score >= 45)
  assert.ok(heuristics({ text: REC_TEXT, rating: 5, existingTexts: [REC_TEXT] }).score < 45, 'copy should fail')
  const live = await api('POST', '/api/authenticity', { token: A.token, body: { kind: 'rec', restaurantId: dosa.id, text: 'Best food ever!!! must visit!!!', rating: 5, dishIds: [] } })
  assert.equal(live.json.verdict, 'fail'); assert.ok(live.json.flags.length)
})

test('publish recommendation: fake rejected, real accepted (+20), one per restaurant', async () => {
  const masala = dishes.find((d) => d.name === 'Masala Dosa'), coffee = dishes.find((d) => d.name === 'Filter Coffee')
  const body = { restaurantId: dosa.id, priceBucket: 'p1', dishIds: [masala.id, coffee.id], bestFor: 'budget', rating: 5, text: REC_TEXT, proofId: A.proof1 }
  const fake = await api('POST', '/api/recommendations', { token: A.token, body: { ...body, text: 'Best food ever!!! must visit!!! call 9876543210 now for discount' } })
  assert.equal(fake.status, 422); assert.equal(fake.json.error, 'fake_review')
  assert.equal((await api('POST', '/api/recommendations', { token: A.token, body: { ...body, proofId: '11111111-1111-1111-1111-111111111111' } })).status, 400)
  assert.equal((await api('POST', '/api/recommendations', { token: A.token, body: { ...body, dishIds: [999999] } })).status, 400)
  const ok = await api('POST', '/api/recommendations', { token: A.token, body })
  assert.equal(ok.status, 201, JSON.stringify(ok.json))
  assert.equal(ok.json.reward.amount, 20); assert.equal(ok.json.wallet.balance, 40)
  assert.equal(ok.json.recommendation.mine, true); assert.equal(ok.json.recommendation.isVeg, true)
  A.rec = ok.json.recommendation.id
  assert.equal((await api('POST', '/api/recommendations', { token: A.token, body })).status, 409, 'one recommendation per restaurant')
  const dup = makeBill('Dosa Docks', 991003); created.push(dup)
  const p2 = await upload(A.token, dosa.id, dup)
  assert.equal((await api('POST', '/api/recommendations', { token: A.token, body: { ...body, proofId: p2.json.proofId, text: REC_TEXT + ' Also nice.' } })).status, 409)
})

test('review based on a recommendation: reviewer +10, recommender +30, guards', async () => {
  B = await signup('b', 'PES University')
  const before = (await api('GET', '/api/wallet', { token: A.token })).json.balance
  const bill = makeBill('Dosa Docks', 661004); created.push(bill)
  const proof = (await upload(B.token, dosa.id, bill)).json.proofId
  const masala = dishes.find((d) => d.name === 'Masala Dosa')
  const body = { priceBucket: 'p1', dishIds: [masala.id], rating: 4, matchedRec: 'mostly', text: REVIEW_TEXT, proofId: proof }
  // own rec blocked
  const own = makeBill('Dosa Docks', 551005); created.push(own)
  const ownProof = (await upload(A.token, dosa.id, own)).json.proofId
  assert.equal((await api('POST', `/api/recommendations/${A.rec}/reviews`, { token: A.token, body: { ...body, proofId: ownProof } })).status, 403)
  // copy of the recommendation text is rejected as fake
  assert.equal((await api('POST', `/api/recommendations/${A.rec}/reviews`, { token: B.token, body: { ...body, text: REC_TEXT } })).status, 422)
  const ok = await api('POST', `/api/recommendations/${A.rec}/reviews`, { token: B.token, body })
  assert.equal(ok.status, 201, JSON.stringify(ok.json))
  assert.equal(ok.json.reward.reviewer, 10); assert.equal(ok.json.reward.recommenderBonus, 30)
  assert.equal(ok.json.wallet.balance, 20 + 10)
  assert.equal((await api('GET', '/api/wallet', { token: A.token })).json.balance - before, 30)
  const again = makeBill('Dosa Docks', 441006); created.push(again)
  const proof2 = (await upload(B.token, dosa.id, again)).json.proofId
  assert.equal((await api('POST', `/api/recommendations/${A.rec}/reviews`, { token: B.token, body: { ...body, proofId: proof2, text: 'Second visit, different mood, the dosa was cooler this time and the sambar tasted watery.' } })).status, 409)
  const detail = (await api('GET', `/api/recommendations/${A.rec}`, { token: B.token })).json
  assert.equal(detail.reviews.length, 1); assert.equal(detail.recommendation.reviewCount, 1); assert.equal(detail.recommendation.agreePct, 100)
  assert.equal(detail.reviews[0].mine, true)
  assert.equal((await api('GET', '/api/reviews/mine', { token: B.token })).json.items.length, 1)
})

test('filters: veg, price bucket, min rating, near me, sort, search', async () => {
  const all = (await api('GET', '/api/recommendations?limit=50')).json
  assert.ok(all.total >= 16)
  const veg = (await api('GET', '/api/recommendations?veg=1&limit=50')).json
  assert.ok(veg.items.length && veg.items.every((x) => x.isVeg && x.dishes.every((d) => d.isVeg)))
  assert.ok(veg.items.length < all.items.length)
  const price = (await api('GET', '/api/recommendations?priceBucket=p1,p2&limit=50')).json
  assert.ok(price.items.length && price.items.every((x) => ['p1', 'p2'].includes(x.priceBucket)))
  const rating = (await api('GET', '/api/recommendations?minRating=5&limit=50')).json
  assert.ok(rating.items.length && rating.items.every((x) => x.rating === 5))
  const near = (await api('GET', '/api/recommendations?lat=13.0067&lng=80.2573&radiusKm=1&limit=50')).json
  assert.ok(near.items.length && near.items.every((x) => x.distanceKm <= 1))
  assert.ok(near.items.some((x) => x.restaurant.name === 'Dosa Docks'))
  const far = (await api('GET', '/api/recommendations?lat=13.0067&lng=80.2573&radiusKm=50&limit=50&sort=near')).json
  assert.ok(far.total > near.total)
  const d = far.items.map((x) => x.distanceKm); assert.deepEqual(d, [...d].sort((a, b) => a - b))
  const search = (await api('GET', '/api/recommendations?q=biryani')).json
  assert.ok(search.items.length && search.items.every((x) => /biryani/i.test(JSON.stringify(x))))
  const combo = (await api('GET', '/api/recommendations?veg=1&priceBucket=p1&minRating=5&lat=13.0067&lng=80.2573&radiusKm=10')).json
  assert.ok(combo.items.every((x) => x.isVeg && x.priceBucket === 'p1' && x.rating === 5))
  assert.equal((await api('GET', '/api/recommendations/mine', { token: A.token })).json.items.length, 1)
})

test('coins -> points -> rupees conversion and game credit caps', async () => {
  const before = (await api('GET', '/api/wallet', { token: B.token })).json
  const g = await api('POST', '/api/wallet/game-credit', { token: B.token, body: { amount: 40, source: 'fishing' } })
  assert.equal(g.json.credited, 40)
  assert.equal((await api('POST', '/api/wallet/game-credit', { token: B.token, body: { amount: 99999, source: 'fishing' } })).status, 400)
  const c = await api('POST', '/api/wallet/convert', { token: B.token, body: { from: 'coins', amount: 10 } })
  assert.equal(c.json.points, before.points + 50); assert.equal(c.json.coins, before.coins + 40 - 10)
  assert.equal((await api('POST', '/api/wallet/convert', { token: B.token, body: { from: 'points', amount: 150 } })).status, 400)
  await api('POST', '/api/wallet/convert', { token: B.token, body: { from: 'coins', amount: 40 } })
  const r = await api('POST', '/api/wallet/convert', { token: B.token, body: { from: 'points', amount: 200 } })
  assert.equal(r.json.rupees, 1)
  assert.equal((await api('POST', '/api/wallet/convert', { token: B.token, body: { from: 'points', amount: 4000 } })).status, 400)
  assert.equal((await api('POST', '/api/wallet/convert', { token: B.token, body: { from: 'coins', amount: 1e6 } })).status, 400)
})

test('wallet spend: insufficient then ok, atomic', async () => {
  const bal = (await api('GET', '/api/wallet', { token: B.token })).json
  assert.equal((await api('POST', '/api/wallet/spend', { token: B.token, body: { amount: bal.balance + 1, item: '5 pickaxes' } })).status, 400)
  const ok = await api('POST', '/api/wallet/spend', { token: B.token, body: { amount: 10, item: 'Single pickaxe' } })
  assert.equal(ok.json.balance, bal.balance - 10)
  const w = (await api('GET', '/api/wallet', { token: B.token })).json
  assert.equal(w.ledger[0].delta, -10); assert.equal(w.lifetimeEarned, bal.lifetimeEarned)
  assert.equal((await api('POST', '/api/wallet/spend', { token: B.token, body: { amount: -5, item: 'x' } })).status, 400)
})

test('privacy: no email, user id or roll number in public JSON; images not retained', async () => {
  const blobs = []
  for (const u of ['/api/recommendations?limit=50', `/api/recommendations/${A.rec}`, '/api/restaurants', `/api/restaurants/${dosa.id}`, '/api/meta', '/api/colleges'])
    blobs.push(JSON.stringify((await api('GET', u, { token: B.token })).json))
  const all = blobs.join('\n')
  for (const bad of [A.email, B.email, A.rollNo, B.rollNo, 'smoke.test', 'userId', 'user_id', 'email', 'rollNo', 'roll_hash']) assert.ok(!all.includes(bad), `leaked ${bad}`)
  const { rows } = await pool.query(`SELECT column_name FROM information_schema.columns WHERE table_name IN ('users','proofs')`)
  assert.ok(!rows.some((r) => /^(email|roll_no|image|raw_text|ocr_text)$/.test(r.column_name)))
  const stray = fs.readdirSync(os.tmpdir()).filter((f) => f.startsWith('bill-') && f.endsWith('.img'))
  assert.equal(stray.length, 0, 'OCR temp files were not deleted')
})
