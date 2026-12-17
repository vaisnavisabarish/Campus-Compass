import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { readPlayer, refreshDay, buy as purchase, dig as uncover, catchFish as landFish } from './adventureModel'
/* oxlint-disable react/only-export-components -- This module exposes the shared context hook with its provider. */
const Context = createContext<ReturnType<typeof usePlayerState> | null>(null)
function usePlayerState() {
  const [player, setPlayer] = useState(readPlayer)
  const [storageError, setStorageError] = useState(() => { try { localStorage.setItem('swiggy-storage-check', '1'); localStorage.removeItem('swiggy-storage-check'); return false } catch { return true } })
  useEffect(() => { try { localStorage.setItem('swiggy-adventures-v1', JSON.stringify(player)); queueMicrotask(() => setStorageError(false)) } catch { queueMicrotask(() => setStorageError(true)) } }, [player])
  useEffect(() => {
    const refresh = () => setPlayer(p => refreshDay(p))
    const timer = window.setInterval(refresh, 1000)
    window.addEventListener('focus', refresh)
    return () => { clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [])
  const buy = (id: string) => setPlayer(p => purchase(p, id))
  const dig = (index: number, day: string) => setPlayer(p => uncover(p, index, day))
  const catchFish = (index: number, premium: boolean) => setPlayer(p => landFish(p, index, premium))
  function redeem(id: string) { setPlayer(p => ({ ...p, coupons: p.coupons.map(c => c.id === id && Date.parse(c.expiry) > Date.now() ? { ...c, redeemed: true } : c) })) }
  return { player, buy, dig, catchFish, redeem, storageError }
}
export function AdventureProvider({ children }: { children: ReactNode }) { const value = usePlayerState(); return <Context.Provider value={value}>{children}</Context.Provider> }
export function useAdventure() { const value = useContext(Context); if (!value) throw new Error('AdventureProvider is required'); return value }
