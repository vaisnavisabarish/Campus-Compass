import type { Authenticity, LedgerEntry, Me, Meta, Proof, Rec, RecFilters, Restaurant, RestaurantDetail, Review, Dish, User, Wallet } from './types'

const TOKEN_KEY = 'swiggy-recs-token'
export const tokenStore = {
  get() { try { return localStorage.getItem(TOKEN_KEY) } catch { return null } },
  set(token: string | null) { try { token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY) } catch { /* session only */ } },
}

export class ApiError extends Error {
  status: number; code: string; data: Record<string, unknown>
  constructor(status: number, code: string, message: string, data: Record<string, unknown> = {}) { super(message); this.status = status; this.code = code; this.data = data }
}

async function call<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const headers = new Headers(init.headers)
  const token = tokenStore.get()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  let body = init.body
  if (init.json !== undefined) { headers.set('Content-Type', 'application/json'); body = JSON.stringify(init.json) }
  let res: Response
  try { res = await fetch(`/api${path}`, { ...init, headers, body }) }
  catch { throw new ApiError(0, 'network', 'Cannot reach the server. Is the API running?') }
  const data = await res.json().catch(() => ({})) as Record<string, unknown>
  if (!res.ok) throw new ApiError(res.status, String(data.error ?? 'error'), String(data.message ?? 'Something went wrong. Please try again.'), data)
  return data as T
}
const post = <T>(path: string, json?: unknown) => call<T>(path, { method: 'POST', json: json ?? {} })

export const api = {
  meta: () => call<Meta>('/meta'),
  colleges: () => call<{ colleges: string[] }>('/colleges'),
  requestOtp: (email: string) => post<{ ok: true; devOtp?: string }>('/auth/request-otp', { email }),
  verifyOtp: (email: string, otp: string) => post<{ token: string; isNew: boolean; user: User }>('/auth/verify-otp', { email, otp }),
  logout: () => post<{ ok: true }>('/auth/logout'),
  me: () => call<Me>('/me'),
  wheel: () => call<{ candidates: string[] }>('/handles/wheel'),
  onboard: (b: { college: string; rollNo: string; handle: string }) => post<Me>('/me/onboard', b),
  setHandle: (handle: string) => call<{ user: User }>('/me/handle', { method: 'PUT', json: { handle } }),
  restaurants: (q = '') => call<{ items: Restaurant[] }>(`/restaurants?q=${encodeURIComponent(q)}`),
  restaurant: (id: number) => call<RestaurantDetail>(`/restaurants/${id}`),
  recs: (f: RecFilters) => {
    const p = new URLSearchParams()
    if (f.lat != null && f.lng != null) { p.set('lat', String(f.lat)); p.set('lng', String(f.lng)); p.set('radiusKm', String(f.radiusKm ?? 5)) }
    if (f.veg) p.set('veg', '1')
    if (f.priceBucket?.length) p.set('priceBucket', f.priceBucket.join(','))
    if (f.minRating) p.set('minRating', String(f.minRating))
    if (f.q) p.set('q', f.q)
    p.set('sort', f.sort ?? 'new'); p.set('limit', String(f.limit ?? 12)); p.set('offset', String(f.offset ?? 0))
    return call<{ items: Rec[]; total: number }>(`/recommendations?${p}`)
  },
  myRecs: () => call<{ items: Rec[] }>('/recommendations/mine'),
  rec: (id: number) => call<{ recommendation: Rec; restaurantDishes: Dish[]; reviews: Review[] }>(`/recommendations/${id}`),
  myReviews: () => call<{ items: Review[] }>('/reviews/mine'),
  uploadProof: (restaurantId: number, image: File) => {
    const fd = new FormData(); fd.append('restaurantId', String(restaurantId)); fd.append('image', image)
    return call<Proof>('/proofs', { method: 'POST', body: fd })
  },
  authenticity: (b: { kind: 'rec' | 'review'; restaurantId: number; text: string; rating: number; dishIds: number[] }) => post<Authenticity>('/authenticity', b),
  postRec: (b: { restaurantId: number; priceBucket: string; dishIds: number[]; bestFor: string; rating: number; text: string; proofId: number }) =>
    post<{ recommendation: Rec; reward: { amount: number }; wallet: { balance: number } }>('/recommendations', b),
  postReview: (recId: number, b: { priceBucket: string; dishIds: number[]; rating: number; matchedRec: string; text: string; proofId: number }) =>
    post<{ review: Review; reward: { reviewer: number; recommenderBonus: number }; wallet: { balance: number } }>(`/recommendations/${recId}/reviews`, b),
  wallet: () => call<Wallet & { ledger: LedgerEntry[] }>('/wallet'),
  spend: (amount: number, item: string) => post<{ balance: number }>('/wallet/spend', { amount, item }),
  convert: (from: 'coins' | 'points', amount: number) => post<Wallet & { ledger: LedgerEntry[] }>('/wallet/convert', { from, amount }),
  gameCredit: (amount: number, source: 'fishing' | 'treasure') => post<{ credited: number; balance: number }>('/wallet/game-credit', { amount, source }),
}
