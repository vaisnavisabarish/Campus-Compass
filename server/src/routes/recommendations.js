import { Router } from 'express'
import { bestForLabel, config, priceLabel } from '../config.js'
import { query, tx } from '../db.js'
import { ApiError, optionalAuth, requireOnboarded } from '../auth.js'
import { publishLimiter } from '../limits.js'
import { checkAuthenticity } from '../services/authenticity.js'
import { balanceOf, credit } from '../services/rewards.js'
import { consumeProof } from './proofs.js'

const r = Router()
const DIST = `CASE WHEN $LAT::float8 IS NULL THEN NULL ELSE 6371*acos(least(1, cos(radians($LAT::float8))*cos(radians(r.lat))*cos(radians(r.lng)-radians($LNG::float8))+sin(radians($LAT::float8))*sin(radians(r.lat)))) END`

const BASE = (distSql) => `
  SELECT rec.id, rec.user_id, rec.price_bucket, rec.best_for, rec.rating, rec.text, rec.is_veg, rec.created_at,
    r.id AS rid, r.name AS rname, r.area, r.lat, r.lng, u.handle, u.college,
    ${distSql} AS distance_km,
    (SELECT count(*) FROM reviews v WHERE v.rec_id=rec.id) AS review_count,
    (SELECT round(100.0*count(*) FILTER (WHERE v.matched_rec IN ('yes','mostly'))/nullif(count(*),0)) FROM reviews v WHERE v.rec_id=rec.id) AS agree_pct,
    (SELECT coalesce(json_agg(json_build_object('id',d.id,'name',d.name,'isVeg',d.is_veg) ORDER BY d.id),'[]'::json) FROM recommendation_dishes rd JOIN dishes d ON d.id=rd.dish_id WHERE rd.rec_id=rec.id) AS dishes
  FROM recommendations rec JOIN restaurants r ON r.id=rec.restaurant_id JOIN users u ON u.id=rec.user_id`

const mapRec = (x, me) => ({
  id: x.id, restaurant: { id: x.rid, name: x.rname, area: x.area, lat: x.lat, lng: x.lng },
  distanceKm: x.distance_km == null ? null : Math.round(x.distance_km * 10) / 10,
  author: { handle: x.handle, college: x.college },
  priceBucket: x.price_bucket, priceLabel: priceLabel(x.price_bucket), dishes: x.dishes, isVeg: x.is_veg,
  bestFor: x.best_for, bestForLabel: bestForLabel(x.best_for), rating: x.rating, text: x.text, verified: true,
  reviewCount: x.review_count, agreePct: x.agree_pct, createdAt: x.created_at, mine: !!me && me.id === x.user_id,
})
const mapReview = (x, me) => ({
  id: x.id, recId: x.rec_id, author: { handle: x.handle, college: x.college }, priceBucket: x.price_bucket, priceLabel: priceLabel(x.price_bucket),
  dishes: x.dishes, rating: x.rating, matchedRec: x.matched_rec, text: x.text, createdAt: x.created_at, mine: !!me && me.id === x.user_id,
})
const REVIEW_SELECT = `SELECT v.id, v.rec_id, v.user_id, v.price_bucket, v.rating, v.matched_rec, v.text, v.created_at, u.handle, u.college,
  (SELECT coalesce(json_agg(json_build_object('id',d.id,'name',d.name,'isVeg',d.is_veg) ORDER BY d.id),'[]'::json) FROM review_dishes rd JOIN dishes d ON d.id=rd.dish_id WHERE rd.review_id=v.id) AS dishes
  FROM reviews v JOIN users u ON u.id=v.user_id`

// ---------- shared validation ----------
const intRating = (v) => { if (!Number.isInteger(v) || v < 1 || v > 5) throw new ApiError(400, 'invalid_rating', 'Rating must be 1 to 5 stars.'); return v }
const bucket = (v) => { if (!config.priceBuckets.some((b) => b.id === v)) throw new ApiError(400, 'invalid_price', 'Pick a price range.'); return v }
const text = (v, [min, max]) => {
  const t = String(v ?? '').replace(/\s+/g, ' ').trim()
  if (t.length < min || t.length > max) throw new ApiError(400, 'invalid_text', `Write between ${min} and ${max} characters.`)
  return t
}
async function dishesFor(restaurantId, ids, min, max) {
  if (!Array.isArray(ids) || !ids.every(Number.isInteger)) throw new ApiError(400, 'invalid_dishes', 'Choose dishes from the list.')
  const uniq = [...new Set(ids)]
  if (uniq.length < min || uniq.length > max) throw new ApiError(400, 'invalid_dishes', min ? `Pick between ${min} and ${max} dishes.` : `Pick up to ${max} dishes.`)
  if (!uniq.length) return []
  const { rows } = await query('SELECT id, name, is_veg FROM dishes WHERE restaurant_id=$1 AND id = ANY($2)', [restaurantId, uniq])
  if (rows.length !== uniq.length) throw new ApiError(400, 'invalid_dishes', 'Those dishes are not on this restaurant\'s menu.')
  return rows
}
async function restaurant(id) {
  const { rows } = await query('SELECT id, name FROM restaurants WHERE id=$1', [Number(id) || 0])
  if (!rows[0]) throw new ApiError(404, 'restaurant_not_found', 'Restaurant not found.')
  return rows[0]
}

// ---------- authenticity preview ----------
r.post('/authenticity', requireOnboarded, async (req, res) => {
  const b = req.body || {}
  const rest = await restaurant(b.restaurantId)
  const dishes = Array.isArray(b.dishIds) && b.dishIds.every(Number.isInteger) && b.dishIds.length
    ? (await query('SELECT name FROM dishes WHERE restaurant_id=$1 AND id = ANY($2)', [rest.id, b.dishIds])).rows : []
  if (typeof b.text !== 'string') throw new ApiError(400, 'invalid_text', 'Write something first.')
  res.json(await checkAuthenticity({ userId: req.user.id, text: b.text.slice(0, 2000), rating: Number(b.rating) || 3, restaurantId: rest.id, restaurantName: rest.name, dishNames: dishes.map((d) => d.name) }))
})

// ---------- recommendations ----------
r.post('/recommendations', requireOnboarded, publishLimiter, async (req, res) => {
  const b = req.body || {}
  const rest = await restaurant(b.restaurantId)
  const price = bucket(b.priceBucket), rating = intRating(b.rating), t = text(b.text, config.limits.recText)
  if (!config.bestFor.some((x) => x.id === b.bestFor)) throw new ApiError(400, 'invalid_best_for', 'Pick what it is best for.')
  const dishes = await dishesFor(rest.id, b.dishIds, 1, config.limits.maxRecDishes)
  const dup = await query('SELECT 1 FROM recommendations WHERE user_id=$1 AND restaurant_id=$2', [req.user.id, rest.id])
  if (dup.rows[0]) throw new ApiError(409, 'already_recommended', 'You have already recommended this restaurant.')
  const authenticity = await checkAuthenticity({ userId: req.user.id, text: t, rating, restaurantId: rest.id, restaurantName: rest.name, dishNames: dishes.map((d) => d.name) })
  if (authenticity.verdict === 'fail') throw new ApiError(422, 'fake_review', 'This reads like a generic or fake review. Add real detail about what you ate and try again.', { authenticity })
  const out = await tx(async (client) => {
    await consumeProof(client, b.proofId, req.user.id, rest.id)
    let id
    try {
      id = (await client.query(
        `INSERT INTO recommendations(user_id,restaurant_id,price_bucket,best_for,rating,text,is_veg,proof_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
        [req.user.id, rest.id, price, b.bestFor, rating, t, dishes.every((d) => d.is_veg), b.proofId])).rows[0].id
    } catch (e) { if (e.code === '23505') throw new ApiError(409, 'already_recommended', 'You have already recommended this restaurant.'); throw e }
    for (const d of dishes) await client.query('INSERT INTO recommendation_dishes VALUES($1,$2)', [id, d.id])
    await credit(client, req.user.id, config.rewards.recommendation, 'rec_posted', `Recommended ${rest.name}`, 'recommendation', id)
    return { id, balance: await balanceOf(client, req.user.id) }
  })
  const { rows } = await query(`${BASE('NULL::float8')} WHERE rec.id=$1`, [out.id])
  res.status(201).json({ recommendation: mapRec(rows[0], req.user), reward: { amount: config.rewards.recommendation }, wallet: { balance: out.balance } })
})

r.get('/recommendations', optionalAuth, async (req, res) => {
  const q = req.query, p = []
  const arg = (v) => (p.push(v), `$${p.length}`)
  const lat = Number(q.lat), lng = Number(q.lng)
  const near = q.lat !== undefined && q.lng !== undefined && Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180
  const latP = arg(near ? lat : null), lngP = arg(near ? lng : null)
  const where = []
  if (near) where.push(`distance_km <= ${arg(Math.min(Math.max(Number(q.radiusKm) || 5, 0.1), 50))}`)
  if (q.veg === '1' || q.veg === 'true') where.push('is_veg')
  const buckets = String(q.priceBucket || '').split(',').filter((b) => config.priceBuckets.some((x) => x.id === b))
  if (buckets.length) where.push(`price_bucket = ANY(${arg(buckets)})`)
  if (Number(q.minRating) >= 1) where.push(`rating >= ${arg(Math.min(5, Math.floor(Number(q.minRating))))}`)
  const s = String(q.q || '').trim().replace(/[%_]/g, '')
  if (s) where.push(`(rname ILIKE ${arg(`%${s}%`)} OR area ILIKE $${p.length} OR text ILIKE $${p.length} OR dishes::text ILIKE $${p.length})`)
  const order = { new: 'created_at DESC', rating: 'rating DESC, review_count DESC, created_at DESC', near: 'distance_km ASC NULLS LAST, created_at DESC', reviewed: 'review_count DESC, created_at DESC' }[q.sort] || 'created_at DESC'
  const limit = Math.min(Math.max(parseInt(q.limit) || 20, 1), 50), offset = Math.max(parseInt(q.offset) || 0, 0)
  const sql = `SELECT *, count(*) OVER() AS total FROM (${BASE(DIST.replaceAll('$LAT', latP).replaceAll('$LNG', lngP))}) t ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${order}, id DESC LIMIT ${limit} OFFSET ${offset}`
  const { rows } = await query(sql, p)
  res.json({ items: rows.map((x) => mapRec(x, req.user)), total: rows[0]?.total ?? 0 })
})

r.get('/recommendations/mine', requireOnboarded, async (req, res) => {
  const { rows } = await query(`${BASE('NULL::float8')} WHERE rec.user_id=$1 ORDER BY rec.created_at DESC`, [req.user.id])
  res.json({ items: rows.map((x) => mapRec(x, req.user)) })
})

r.get('/recommendations/:id', optionalAuth, async (req, res) => {
  const id = Number(req.params.id) || 0
  const { rows } = await query(`${BASE('NULL::float8')} WHERE rec.id=$1`, [id])
  if (!rows[0]) throw new ApiError(404, 'not_found', 'Recommendation not found.')
  const [d, v] = await Promise.all([
    query('SELECT id, name, is_veg FROM dishes WHERE restaurant_id=$1 ORDER BY id', [rows[0].rid]),
    query(`${REVIEW_SELECT} WHERE v.rec_id=$1 ORDER BY v.created_at DESC`, [id]),
  ])
  res.json({ recommendation: mapRec(rows[0], req.user), restaurantDishes: d.rows.map((x) => ({ id: x.id, name: x.name, isVeg: x.is_veg })), reviews: v.rows.map((x) => mapReview(x, req.user)) })
})

// ---------- reviews based on a recommendation ----------
r.post('/recommendations/:id/reviews', requireOnboarded, publishLimiter, async (req, res) => {
  const recId = Number(req.params.id) || 0
  const { rows: rr } = await query('SELECT rec.id, rec.user_id, rec.restaurant_id, r.name FROM recommendations rec JOIN restaurants r ON r.id=rec.restaurant_id WHERE rec.id=$1', [recId])
  const rec = rr[0]
  if (!rec) throw new ApiError(404, 'not_found', 'Recommendation not found.')
  if (rec.user_id === req.user.id) throw new ApiError(403, 'own_recommendation', 'You cannot review your own recommendation.')
  if ((await query('SELECT 1 FROM reviews WHERE rec_id=$1 AND user_id=$2', [recId, req.user.id])).rows[0]) throw new ApiError(409, 'already_reviewed', 'You have already reviewed this recommendation.')
  const b = req.body || {}
  const price = bucket(b.priceBucket), rating = intRating(b.rating), t = text(b.text, config.limits.reviewText)
  if (!config.matchOptions.some((x) => x.id === b.matchedRec)) throw new ApiError(400, 'invalid_match', 'Tell us whether it matched the recommendation.')
  const dishes = await dishesFor(rec.restaurant_id, b.dishIds ?? [], 0, config.limits.maxReviewDishes)
  const authenticity = await checkAuthenticity({ userId: req.user.id, text: t, rating, restaurantId: rec.restaurant_id, restaurantName: rec.name, dishNames: dishes.map((d) => d.name) })
  if (authenticity.verdict === 'fail') throw new ApiError(422, 'fake_review', 'This reads like a generic or fake review. Add real detail about what you ate and try again.', { authenticity })
  const out = await tx(async (client) => {
    await consumeProof(client, b.proofId, req.user.id, rec.restaurant_id)
    let id
    try {
      id = (await client.query(`INSERT INTO reviews(rec_id,user_id,price_bucket,rating,matched_rec,text,proof_id) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id`, [recId, req.user.id, price, rating, b.matchedRec, t, b.proofId])).rows[0].id
    } catch (e) { if (e.code === '23505') throw new ApiError(409, 'already_reviewed', 'You have already reviewed this recommendation.'); throw e }
    for (const d of dishes) await client.query('INSERT INTO review_dishes VALUES($1,$2)', [id, d.id])
    await credit(client, req.user.id, config.rewards.review, 'review_posted', `Reviewed ${rec.name}`, 'review', id)
    // Fixed bonus to the recommender, bounded per rec and per day (serialised per recommender)
    await client.query('SELECT 1 FROM users WHERE id=$1 FOR UPDATE', [rec.user_id])
    const paid = (await client.query('SELECT count(*) AS c FROM reviews WHERE rec_id=$1 AND bonus_paid', [recId])).rows[0].c
    const today = (await client.query(`SELECT coalesce(sum(delta),0) AS s FROM ledger WHERE user_id=$1 AND reason='rec_reviewed' AND created_at > now() - interval '1 day'`, [rec.user_id])).rows[0].s
    let bonus = 0
    if (paid < config.rewards.maxRewardedReviewsPerRec && today + config.rewards.recommenderBonus <= config.rewards.recommenderDailyCap) {
      bonus = config.rewards.recommenderBonus
      await credit(client, rec.user_id, bonus, 'rec_reviewed', `Someone reviewed your ${rec.name} recommendation`, 'review', id)
      await client.query('UPDATE reviews SET bonus_paid=true WHERE id=$1', [id])
    }
    return { id, bonus, balance: await balanceOf(client, req.user.id) }
  })
  const { rows } = await query(`${REVIEW_SELECT} WHERE v.id=$1`, [out.id])
  res.status(201).json({ review: mapReview(rows[0], req.user), reward: { reviewer: config.rewards.review, recommenderBonus: out.bonus }, wallet: { balance: out.balance } })
})

r.get('/reviews/mine', requireOnboarded, async (req, res) => {
  const { rows } = await query(`${REVIEW_SELECT} WHERE v.user_id=$1 ORDER BY v.created_at DESC`, [req.user.id])
  const { rows: rs } = await query(`SELECT v.id, r.id AS rid, r.name FROM reviews v JOIN recommendations rec ON rec.id=v.rec_id JOIN restaurants r ON r.id=rec.restaurant_id WHERE v.user_id=$1`, [req.user.id])
  const m = new Map(rs.map((x) => [x.id, { id: x.rid, name: x.name }]))
  res.json({ items: rows.map((x) => ({ ...mapReview(x, req.user), restaurant: m.get(x.id) })) })
})
export default r
