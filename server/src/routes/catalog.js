import { Router } from 'express'
import { config } from '../config.js'
import { query } from '../db.js'
import { ApiError } from '../auth.js'

const r = Router()
r.get('/meta', (_q, res) => res.json({
  priceBuckets: config.priceBuckets, bestFor: config.bestFor, matchOptions: config.matchOptions,
  economy: { pointsPerCoin: config.economy.pointsPerCoin, pointsPerRupee: config.economy.pointsPerRupee },
  rewards: { welcome: config.rewards.welcome, recommendation: config.rewards.recommendation, review: config.rewards.review, recommenderBonus: config.rewards.recommenderBonus },
}))

const SELECT = `SELECT r.id, r.name, r.area, r.city, r.lat, r.lng, r.veg_type, r.cuisine,
  (SELECT count(*) FROM recommendations x WHERE x.restaurant_id=r.id) AS rec_count,
  (SELECT round(avg(x.rating)::numeric,1) FROM recommendations x WHERE x.restaurant_id=r.id) AS avg_rating FROM restaurants r`
export const mapRestaurant = (x) => ({ id: x.id, name: x.name, area: x.area, city: x.city, lat: x.lat, lng: x.lng, vegType: x.veg_type, cuisine: x.cuisine, recCount: x.rec_count, avgRating: x.avg_rating })

r.get('/restaurants', async (req, res) => {
  const q = String(req.query.q || '').trim()
  const { rows } = q
    ? await query(`${SELECT} WHERE r.name ILIKE $1 OR r.area ILIKE $1 OR r.cuisine ILIKE $1 ORDER BY r.name LIMIT 50`, [`%${q.replace(/[%_]/g, '')}%`])
    : await query(`${SELECT} ORDER BY r.name LIMIT 100`)
  res.json({ items: rows.map(mapRestaurant) })
})
r.get('/restaurants/:id', async (req, res) => {
  const { rows } = await query(`${SELECT} WHERE r.id=$1`, [Number(req.params.id) || 0])
  if (!rows[0]) throw new ApiError(404, 'not_found', 'Restaurant not found.')
  const { rows: d } = await query('SELECT id, name, is_veg FROM dishes WHERE restaurant_id=$1 ORDER BY id', [rows[0].id])
  res.json({ ...mapRestaurant(rows[0]), dishes: d.map((x) => ({ id: x.id, name: x.name, isVeg: x.is_veg })) })
})
export default r
