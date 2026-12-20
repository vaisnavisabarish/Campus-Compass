import { query } from '../db.js'
import { ApiError } from '../auth.js'
import { config } from '../config.js'

/** Credit coins inside an existing transaction (client). Ledger is append-only. */
export async function credit(client, userId, amount, reason, label, refType = null, refId = null) {
  if (amount <= 0) return
  await client.query(
    `INSERT INTO wallets(user_id,balance,lifetime_earned) VALUES($1,$2,$2)
     ON CONFLICT (user_id) DO UPDATE SET balance = wallets.balance + $2, lifetime_earned = wallets.lifetime_earned + $2`, [userId, amount])
  await client.query(`INSERT INTO ledger(user_id,delta,reason,label,ref_type,ref_id) VALUES($1,$2,$3,$4,$5,$6)`, [userId, amount, reason, label, refType, refId == null ? null : String(refId)])
}

/** Atomic spend; throws insufficient_funds. */
export async function spend(client, userId, amount, item) {
  const { rows } = await client.query(`UPDATE wallets SET balance = balance - $2 WHERE user_id=$1 AND balance >= $2 RETURNING balance`, [userId, amount])
  if (!rows[0]) throw new ApiError(400, 'insufficient_funds', 'Not enough coins.')
  await client.query(`INSERT INTO ledger(user_id,delta,reason,label,currency) VALUES($1,$2,'spend',$3,'coins')`, [userId, -amount, `Game Shop · ${String(item).slice(0, 60)}`])
  return rows[0].balance
}

export async function getWallet(userId, limit = 50) {
  const w = (await query('SELECT balance, points, rupees, lifetime_earned, lifetime_points FROM wallets WHERE user_id=$1', [userId])).rows[0] ?? { balance: 0, points: 0, rupees: 0, lifetime_earned: 0, lifetime_points: 0 }
  const { rows } = await query('SELECT id, delta, reason, label, currency, created_at FROM ledger WHERE user_id=$1 ORDER BY id DESC LIMIT $2', [userId, limit])
  return { balance: w.balance, coins: w.balance, points: w.points, rupees: w.rupees, lifetimeEarned: w.lifetime_earned, lifetimePoints: w.lifetime_points,
    ledger: rows.map((r) => ({ id: r.id, delta: r.delta, reason: r.reason, label: r.label, currency: r.currency, createdAt: r.created_at })) }
}
export const balanceOf = async (client, userId) => (await client.query('SELECT balance FROM wallets WHERE user_id=$1', [userId])).rows[0]?.balance ?? 0

/** Manual conversion. coins -> points (amount = coins), points -> rupees (amount = points, multiple of pointsPerRupee). */
export async function convert(client, userId, from, amount) {
  const { pointsPerCoin, pointsPerRupee } = config.economy
  if (from === 'coins') {
    const gain = amount * pointsPerCoin
    const { rows } = await client.query('UPDATE wallets SET balance = balance - $2, points = points + $3, lifetime_points = lifetime_points + $3 WHERE user_id=$1 AND balance >= $2 RETURNING balance', [userId, amount, gain])
    if (!rows[0]) throw new ApiError(400, 'insufficient_funds', 'Not enough coins.')
    await client.query(`INSERT INTO ledger(user_id,delta,reason,label,currency) VALUES($1,$2,'convert','Converted coins to points','coins'),($1,$3,'convert','Converted coins to points','points')`, [userId, -amount, gain])
  } else if (from === 'points') {
    if (amount % pointsPerRupee !== 0) throw new ApiError(400, 'invalid_request', `Points convert to rupees in multiples of ${pointsPerRupee}.`)
    const rupees = amount / pointsPerRupee
    const { rows } = await client.query('UPDATE wallets SET points = points - $2, rupees = rupees + $3 WHERE user_id=$1 AND points >= $2 RETURNING points', [userId, amount, rupees])
    if (!rows[0]) throw new ApiError(400, 'insufficient_funds', 'Not enough Swiggy Points.')
    await client.query(`INSERT INTO ledger(user_id,delta,reason,label,currency) VALUES($1,$2,'convert','Converted points to rupees','points'),($1,$3,'convert','Converted points to rupees','rupees')`, [userId, -amount, rupees])
  } else throw new ApiError(400, 'invalid_request', 'Convert from coins or points.')
}

/** Coins won in the games. Capped per call and per day because game results are produced in the browser. */
export async function gameCredit(client, userId, amount, source) {
  await client.query('SELECT 1 FROM users WHERE id=$1 FOR UPDATE', [userId])
  const used = Number((await client.query(`SELECT coalesce(sum(delta),0) AS s FROM ledger WHERE user_id=$1 AND reason='game' AND created_at > now() - interval '1 day'`, [userId])).rows[0].s)
  const grant = Math.max(0, Math.min(amount, config.economy.gameDailyCap - used))
  if (grant > 0) await credit(client, userId, grant, 'game', source === 'treasure' ? 'Treasure Hunt winnings' : 'Fishing catch')
  return grant
}
