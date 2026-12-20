import { Router } from 'express'
import { requireAuth, ApiError } from '../auth.js'
import { tx } from '../db.js'
import { config } from '../config.js'
import { convert, gameCredit, getWallet, spend } from '../services/rewards.js'

const r = Router()
const posInt = (v, max = 100000) => Number.isInteger(v) && v > 0 && v <= max
r.get('/wallet', requireAuth, async (req, res) => res.json(await getWallet(req.user.id)))
r.post('/wallet/spend', requireAuth, async (req, res) => {
  const amount = req.body?.amount, item = String(req.body?.item || '').trim()
  if (!posInt(amount) || !item) throw new ApiError(400, 'invalid_request', 'amount (positive integer) and item are required.')
  const balance = await tx((c) => spend(c, req.user.id, amount, item))
  res.json({ balance })
})
r.post('/wallet/convert', requireAuth, async (req, res) => {
  const from = req.body?.from, amount = req.body?.amount
  if (!posInt(amount, 10000000)) throw new ApiError(400, 'invalid_request', 'Enter a whole number greater than zero.')
  await tx((c) => convert(c, req.user.id, from, amount))
  res.json(await getWallet(req.user.id))
})
r.post('/wallet/game-credit', requireAuth, async (req, res) => {
  const amount = req.body?.amount, source = req.body?.source === 'treasure' ? 'treasure' : 'fishing'
  if (!posInt(amount, config.economy.gameCreditMax)) throw new ApiError(400, 'invalid_request', 'Invalid game reward.')
  const credited = await tx((c) => gameCredit(c, req.user.id, amount, source))
  const w = await getWallet(req.user.id, 0)
  res.json({ credited, balance: w.balance })
})
export default r
