import crypto from 'node:crypto'
import { query } from '../db.js'

export const ADJECTIVES = ['Crispy', 'Spicy', 'Cheesy', 'Saucy', 'Buttery', 'Zesty', 'Tangy', 'Sizzling', 'Crunchy', 'Toasty', 'Juicy', 'Smoky', 'Fluffy', 'Creamy', 'Peppy', 'Sweet', 'Hungry', 'Golden', 'Masala', 'Cheeky']
export const NOUNS = ['Samosa', 'Dosa', 'Biryani', 'Momo', 'Paratha', 'Jalebi', 'Vada', 'Idli', 'Kulfi', 'Pakora', 'Roll', 'Noodle', 'Pizza', 'Burger', 'Naan', 'Chaat', 'Panda', 'Waffle', 'Chai', 'Laddu']
const RE = new RegExp(`^(${ADJECTIVES.join('|')})(${NOUNS.join('|')})(\\d{2})$`)

export const isValidHandleShape = (h) => typeof h === 'string' && RE.test(h)
const pick = (arr) => arr[crypto.randomInt(arr.length)]
const make = () => `${pick(ADJECTIVES)}${pick(NOUNS)}${String(crypto.randomInt(100)).padStart(2, '0')}`

/** n unused, unique fun handles for the spin wheel. */
export async function wheelCandidates(n = 8) {
  const out = new Set()
  while (out.size < n) {
    const batch = Array.from({ length: n * 2 }, make)
    const { rows } = await query('SELECT handle FROM users WHERE handle = ANY($1)', [batch])
    const taken = new Set(rows.map((r) => r.handle))
    for (const h of batch) if (!taken.has(h) && out.size < n) out.add(h)
  }
  return [...out]
}
