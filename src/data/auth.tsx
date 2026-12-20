import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, tokenStore } from '../api/client'
import type { Me, Meta, Wallet } from '../api/types'
/* oxlint-disable react/only-export-components -- This module exposes the context hook with its provider. */

type AuthState = {
  me: Me | null
  meta: Meta | null
  loading: boolean
  signedIn: boolean
  onboarded: boolean
  coins: number
  points: number
  rupees: number
  signIn: (token: string) => Promise<void>
  signOut: () => Promise<void>
  refresh: () => Promise<void>
  setBalance: (coins: number) => void
  setWallet: (w: Partial<Wallet>) => void
}
const Context = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null)
  const [meta, setMeta] = useState<Meta | null>(null)
  const [loading, setLoading] = useState(() => !!tokenStore.get())

  const refresh = useCallback(async () => {
    if (!tokenStore.get()) { setMe(null); return }
    try { setMe(await api.me()) }
    catch (e) { if ((e as { status?: number }).status === 401) { tokenStore.set(null); setMe(null) } }
  }, [])

  useEffect(() => { api.meta().then(setMeta).catch(() => undefined) }, [])
  useEffect(() => { if (tokenStore.get()) refresh().finally(() => setLoading(false)) }, [refresh])

  const value = useMemo<AuthState>(() => ({
    me, meta, loading,
    signedIn: !!me,
    onboarded: !!me?.user.onboarded,
    coins: me?.wallet.coins ?? 0,
    points: me?.wallet.points ?? 0,
    rupees: me?.wallet.rupees ?? 0,
    signIn: async (token) => { tokenStore.set(token); await refresh() },
    signOut: async () => { try { await api.logout() } catch { /* already signed out */ } tokenStore.set(null); setMe(null) },
    refresh,
    setBalance: (coins) => setMe(m => m ? { ...m, wallet: { ...m.wallet, balance: coins, coins } } : m),
    setWallet: (w) => setMe(m => m ? { ...m, wallet: { ...m.wallet, ...w, coins: w.coins ?? w.balance ?? m.wallet.coins } } : m),
  }), [me, meta, loading, refresh])
  return <Context.Provider value={value}>{children}</Context.Provider>
}
export function useAuth() { const v = useContext(Context); if (!v) throw new Error('AuthProvider is required'); return v }
