import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { readPlayer, refreshDay, storageKey, products, buy as purchase, dig as uncover, catchFish as landFish, type Player } from './adventureModel'
import { api } from '../api/client'
import { useAuth } from './auth'
/* oxlint-disable react/only-export-components -- This module exposes the shared context hook with its provider. */

type Value = ReturnType<typeof usePlayerState>
const Context = createContext<Value | null>(null)

/**
 * Game inventory is saved per student (opaque key from the server). Coins are NOT stored locally:
 * the balance is the server wallet that students fill by posting reviews and playing. Game winnings are credited to it.
 */
function usePlayerState(userKey: string) {
  const auth = useAuth()
  const [local, setLocal] = useState(() => readPlayer(userKey))
  const latest = useRef(local)
  useEffect(() => { latest.current = local }, [local])
  const [storageError, setStorageError] = useState(() => { try { localStorage.setItem('swiggy-storage-check', '1'); localStorage.removeItem('swiggy-storage-check'); return false } catch { return true } })
  useEffect(() => { try { localStorage.setItem(storageKey(userKey), JSON.stringify(local)); queueMicrotask(() => setStorageError(false)) } catch { queueMicrotask(() => setStorageError(true)) } }, [local, userKey])
  useEffect(() => {
    const refresh = () => setLocal(p => refreshDay(p))
    const timer = window.setInterval(refresh, 1000)
    window.addEventListener('focus', refresh)
    return () => { clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [])
  const player: Player = useMemo(() => ({ ...local, coins: auth.coins, points: auth.points }), [local, auth.coins, auth.points])

  /** Returns true when the purchase went through. Everything in the shop is paid with coins from the server wallet. */
  async function buy(id: string): Promise<boolean> {
    const product = products.find(item => item.id === id)
    if (!product) return false
    if (product.field === 'rod' && local.rod >= 3) return false
    try { const { balance } = await api.spend(product.price, product.name); auth.setBalance(balance) } catch { await auth.refresh(); return false }
    setLocal(p => purchase({ ...p, coins: product.price }, id))
    return true
  }
  const payOut = (before: Player, after: Player, source: 'fishing' | 'treasure') => {
    const won = after.coins - before.coins
    if (won > 0) api.gameCredit(won, source).then(r => auth.setBalance(r.balance)).catch(() => auth.refresh())
  }
  const dig = (index: number, day: string) => { const before = latest.current, next = uncover(before, index, day); latest.current = next; setLocal(next); payOut(before, next, 'treasure') }
  const catchFish = (index: number, premium: boolean) => { const before = latest.current, next = landFish(before, index, premium); latest.current = next; setLocal(next); payOut(before, next, 'fishing') }
  function redeem(id: string) { setLocal(p => ({ ...p, coupons: p.coupons.map(c => c.id === id && Date.parse(c.expiry) > Date.now() ? { ...c, redeemed: true } : c) })) }
  return { player, buy, dig, catchFish, redeem, storageError }
}
function Provider({ userKey, children }: { userKey: string; children: ReactNode }) { const value = usePlayerState(userKey); return <Context.Provider value={value}>{children}</Context.Provider> }
/** Re-mounts with a fresh save whenever a different student signs in on this browser. */
export function AdventureProvider({ children }: { children: ReactNode }) {
  const { me } = useAuth()
  const key = me?.user.gameKey ?? 'guest'
  return <Provider key={key} userKey={key}>{children}</Provider>
}
export function useAdventure() { const value = useContext(Context); if (!value) throw new Error('AdventureProvider is required'); return value }
