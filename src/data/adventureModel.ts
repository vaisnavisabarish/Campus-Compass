
export function dayKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)
}
export type Coupon = { id: string; value: number; expiry: string; redeemed: boolean }
type Entry = { id: string; title: string; amount: number; currency: 'SP' | 'AC'; status: 'Approved' | 'Pending' }
export type Player = { points: number; coins: number; pickaxes: number; bait: number; premiumBait: number; rod: number; fish: number[]; coupons: Coupon[]; history: Entry[]; day: string; dug: number[]; totalDigs: number }
export type Treasure = { kind: string; coins: number; coupon?: number }
export function makeBoard(day: string) {
  let seed = Array.from(day).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7)
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
  const variant = Math.floor(Date.parse(`${day}T00:00:00Z`) / 86400000) % 5
  const [cols, rows] = [[4, 4], [5, 4], [5, 5], [6, 5], [6, 6]][variant]!
  const irregular = random() > .4
  const tiles = Array.from({ length: cols * rows }, (_, i) => {
    const missing = irregular && [0, cols - 1, cols * (rows - 1)].includes(i)
    const roll = random()
    const reward: Treasure = roll < .46 ? { kind: 'Small coin pile', coins: 10 } : roll < .75 ? { kind: 'Medium coin pile', coins: 25 } : roll < .9 ? { kind: 'Large coin pile', coins: 60 } : roll < .97 ? { kind: 'Gold chest', coins: 120 } : { kind: 'Special chest', coins: 80, coupon: 50 }
    return missing ? null : reward
  })
  return { cols, rows, theme: variant, tiles }
}
const initial = (): Player => ({ points: 500, coins: 250, pickaxes: 5, bait: 3, premiumBait: 0, rod: 0, fish: [0, 0, 0, 0], coupons: [], day: dayKey(), dug: [], totalDigs: 0, history: [
  { id: 'welcome', title: 'Welcome demo balance', amount: 500, currency: 'SP', status: 'Approved' },
  { id: 'coins', title: 'Starter adventure balance', amount: 250, currency: 'AC', status: 'Approved' },
  { id: 'pending', title: 'Quality recommendation · simulated', amount: 40, currency: 'SP', status: 'Pending' },
] })
export function refreshDay(p: Player, day = dayKey()): Player { return p.day === day ? p : { ...p, day, dug: [] } }
export function readPlayer(): Player {
  try {
    const p = JSON.parse(localStorage.getItem('swiggy-adventures-v1') || 'null') as Player | null
    if (p && ['points', 'coins', 'pickaxes', 'bait', 'premiumBait', 'rod'].every(k => Number.isInteger(p[k as keyof Player]) && Number(p[k as keyof Player]) >= 0) && Array.isArray(p.dug) && Array.isArray(p.history) && Array.isArray(p.coupons) && Array.isArray(p.fish) && p.fish.length === 4) return refreshDay({ ...p, totalDigs: p.totalDigs || p.dug.length })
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

      const p = refreshDay(current), reward = makeBoard(p.day).tiles[index]
      if (p.day !== day || !reward || p.pickaxes < 1 || p.dug.includes(index)) return p
      return { ...p, pickaxes: p.pickaxes - 1, coins: p.coins + reward.coins, dug: [...p.dug, index], totalDigs: p.totalDigs + 1, coupons: reward.coupon ? [...p.coupons, { id: `${p.day}-${index}`, value: reward.coupon, expiry: new Date(Date.now() + 7 * 86400000).toISOString(), redeemed: false }] : p.coupons, history: log(p, reward.kind, reward.coins, 'AC') }
}
export function catchFish(current: Player, index: number, premium: boolean) {

      const p = refreshDay(current), field = premium ? 'premiumBait' : 'bait'
      if (p[field] < 1) return p
      const fish = [...p.fish]; fish[index] = (fish[index] || 0) + 1
      const amount = [10, 20, 50, 100][index]! + p.rod * 5
      return { ...p, [field]: p[field] - 1, fish, coins: p.coins + amount, history: log(p, `${['Goldfish', 'Blue Tang', 'Koi', 'Golden Fish'][index]} catch`, amount, 'AC') }
}
