export type PriceBucket = { id: string; label: string; min: number; max: number | null }
export type Option = { id: string; label: string }
export type Meta = {
  priceBuckets: PriceBucket[]
  bestFor: Option[]
  matchOptions: Option[]
  economy: { pointsPerCoin: number; pointsPerRupee: number }
  rewards: { welcome: number; recommendation: number; review: number; recommenderBonus: number }
}
export type Dish = { id: number; name: string; isVeg: boolean }
export type Restaurant = { id: number; name: string; area: string; city: string; lat: number; lng: number; vegType: 'veg' | 'nonveg' | 'both'; cuisine: string; recCount: number; avgRating: number | null }
export type RestaurantDetail = Restaurant & { dishes: Dish[] }
export type Author = { handle: string; college: string }
export type Rec = {
  id: number
  restaurant: { id: number; name: string; area: string; lat: number; lng: number }
  distanceKm: number | null
  author: Author
  priceBucket: string; priceLabel: string
  dishes: Dish[]; isVeg: boolean
  bestFor: string; bestForLabel: string
  rating: number; text: string; verified: boolean
  reviewCount: number; agreePct: number | null
  createdAt: string; mine: boolean
}
export type Review = {
  id: number; recId: number; author: Author
  priceBucket: string; priceLabel: string
  dishes: Dish[]; rating: number
  matchedRec: 'yes' | 'mostly' | 'no'
  text: string; createdAt: string; mine: boolean
  restaurant?: { id: number; name: string }
}
export type User = { handle: string | null; college: string | null; onboarded: boolean; gameKey?: string }
export type Wallet = { balance: number; coins: number; points: number; rupees: number; lifetimeEarned: number }
export type Me = { user: User; wallet: Wallet; stats: { recommendations: number; reviews: number } }
export type LedgerEntry = { id: number; delta: number; reason: string; label: string; currency: 'coins' | 'points' | 'rupees'; createdAt: string }
export type Proof = {
  proofId: number; status: 'verified' | 'weak' | 'mismatch'; score: number; restaurantName: string; usable: boolean
  extracted: { total: number | null; date: string | null; billAgeDays: number | null }
  issues: string[]
}
export type Flag = { code: string; label: string; severity: 'low' | 'med' | 'high' }
export type Authenticity = { score: number; verdict: 'pass' | 'fail'; flags: Flag[]; engine: string }
export type RecFilters = {
  lat?: number; lng?: number; radiusKm?: number; veg?: boolean; priceBucket?: string[]; minRating?: number
  q?: string; sort?: 'new' | 'rating' | 'near' | 'reviewed'; limit?: number; offset?: number
}
