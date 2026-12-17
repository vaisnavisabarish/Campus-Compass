import { makeBoard, discoveryAt, type TreasureBoard, type TreasureProgress } from './treasureBoard'
export { makeBoard } from './treasureBoard'
export type { TreasureReward as Treasure } from './treasureBoard'

export function dayKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}
export type Coupon = { id: string; value: number; expiry: string; redeemed: boolean }
type Entry = { id: string; title: string; amount: number; currency: 'SP' | 'AC'; status: 'Approved' | 'Pending' }
export type Player = { points: number; coins: number; pickaxes: number; bait: number; premiumBait: number; rod: number; fish: number[]; coupons: Coupon[]; history: Entry[]; day: string; dug: number[]; totalDigs: number; board: TreasureBoard; treasureProgress: Record<string, TreasureProgress> }
const initial = (): Player => ({ points: 500, coins: 250, pickaxes: 5, bait: 3, premiumBait: 0, rod: 0, fish: [0, 0, 0, 0], coupons: [], day: dayKey(), dug: [], totalDigs: 0, board: makeBoard(dayKey()), treasureProgress: {}, history: [
  { id: 'welcome', title: 'Welcome demo balance', amount: 500, currency: 'SP', status: 'Approved' },
  { id: 'coins', title: 'Starter adventure balance', amount: 250, currency: 'AC', status: 'Approved' },
  { id: 'pending', title: 'Quality recommendation · simulated', amount: 40, currency: 'SP', status: 'Pending' },
] })
export function refreshDay(p: Player, day = dayKey()): Player {
  if (p.day !== day) return { ...p, day, dug: [], board: makeBoard(day), treasureProgress: {} }
  if (!p.board || p.board.version !== 2 || p.board.day !== day) {
    // Legacy saves retain earned rewards and consumed tools. Previously cleared stones are
    // excluded from new placements, so upgrading cannot award an old discovery again.
    const board = makeBoard(day, p.dug)
    return { ...p, board, dug: p.dug.filter(id => !!board.tiles[id]), treasureProgress: {} }
  }
  return p
}
export function readPlayer(): Player {
  try {
    const p = JSON.parse(localStorage.getItem('swiggy-adventures-v1') || 'null') as Player | null
    if (p && ['points', 'coins', 'pickaxes', 'bait', 'premiumBait', 'rod'].every(k => Number.isInteger(p[k as keyof Player]) && Number(p[k as keyof Player]) >= 0) && Array.isArray(p.dug) && Array.isArray(p.history) && Array.isArray(p.coupons) && Array.isArray(p.fish) && p.fish.length === 4) return refreshDay({ ...p, totalDigs: p.totalDigs ?? p.dug.length })
  } catch { /* A fresh demo can recover from unavailable or invalid storage. */ }
  return initial()
}
export const products = [
  { id: 'axe1', name: 'Single pickaxe', detail: 'One more discovery', price: 10, currency: 'SP', field: 'pickaxes', quantity: 1, category: 'Treasure Hunt' },
  { id: 'axe5', name: '5 pickaxes', detail: 'The little explorer bundle', price: 45, currency: 'SP', field: 'pickaxes', quantity: 5, category: 'Treasure Hunt' },
  { id: 'axe10', name: '10 pickaxes', detail: 'A pocketful of possibilities', price: 85, currency: 'SP', field: 'pickaxes', quantity: 10, category: 'Treasure Hunt' },
  { id: 'bait', name: 'Basic bait', detail: 'Three casts at the quiet pond', price: 15, currency: 'SP', field: 'bait', quantity: 3, category: 'Fishing' },
  { id: 'premium', name: 'Premium bait', detail: 'Three casts with better rare-fish odds', price: 30, currency: 'SP', field: 'premiumBait', quantity: 3, category: 'Fishing' },
  { id: 'rod', name: 'Rod upgrade', detail: 'Permanent +5 AC per catch · max level 3', price: 150, currency: 'AC', field: 'rod', quantity: 1, category: 'Fishing' },
] as const
const log = (p: Player, title: string, amount: number, currency: 'SP' | 'AC') => [{ id: crypto.randomUUID(), title, amount, currency, status: 'Approved' as const }, ...p.history]
export function buy(current: Player, id: string) {
    const product = products.find(item => item.id === id)
    if (!product) return current

      const p = refreshDay(current), balance = product.currency === 'SP' ? 'points' : 'coins'
      if (p[balance] < product.price || (product.field === 'rod' && p.rod >= 3)) return p
      return { ...p, [balance]: p[balance] - product.price, [product.field]: p[product.field] + product.quantity, history: log(p, product.name, -product.price, product.currency) }
}
export function dig(current: Player, index: number, day: string) {
  const p = refreshDay(current)
  if (p.day !== day || !Number.isInteger(index) || !p.board.tiles[index] || p.pickaxes < 1 || p.dug.includes(index)) return p
  const outcome = discoveryAt(p.board, p.dug, p.treasureProgress, index)
  const next = { ...p, pickaxes: p.pickaxes - 1, dug: [...p.dug, index], totalDigs: p.totalDigs + 1 }
  if (outcome.type === 'empty') return next
  const treasure = outcome.treasure
  const completed = treasure.tileIds.every(id => next.dug.includes(id))
  next.treasureProgress = { ...p.treasureProgress, [treasure.id]: {
    revealedTileIds: treasure.tileIds.filter(id => next.dug.includes(id)), completed,
    claimed: p.treasureProgress[treasure.id]?.claimed || outcome.type === 'reward',
  } }
  if (outcome.type !== 'reward') return next
  const reward = treasure.reward
  return { ...next, coins: p.coins + reward.coins,
    coupons: reward.coupon ? [...p.coupons, { id: treasure.id, value: reward.coupon, expiry: new Date(Date.now() + 7 * 86400000).toISOString(), redeemed: false }] : p.coupons,
    history: log(p, reward.kind, reward.coins, 'AC'),
  }
}
export function catchFish(current: Player, index: number, premium: boolean) {

      const p = refreshDay(current), field = premium ? 'premiumBait' : 'bait'
      if (p[field] < 1) return p
      const fish = [...p.fish]; fish[index] = (fish[index] || 0) + 1
      const amount = [10, 20, 50, 100][index]! + p.rod * 5
      return { ...p, [field]: p[field] - 1, fish, coins: p.coins + amount, history: log(p, `${['Goldfish', 'Blue Tang', 'Koi', 'Golden Fish'][index]} catch`, amount, 'AC') }
}
