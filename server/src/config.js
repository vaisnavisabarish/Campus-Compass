import 'dotenv/config'

const bool = (v, d = false) => (v === undefined || v === '' ? d : ['1', 'true', 'yes'].includes(String(v).toLowerCase()))

/** Single source of truth for rewards, thresholds and fixed question options. */
export const config = {
  port: Number(process.env.PORT || 4000),
  databaseUrl: process.env.DATABASE_URL || 'postgres://swiggy:swiggy@localhost:5432/swiggy_recs',
  pepper: process.env.SECRET_PEPPER || 'dev-only-pepper-change-me',
  demoMode: bool(process.env.DEMO_MODE, false), // test-only: returns the OTP in the API response
  production: process.env.NODE_ENV === 'production',
  smtpUrl: process.env.SMTP_URL || '',
  mailFrom: process.env.MAIL_FROM || 'Plate Quest <no-reply@platequest.app>',
  allowedOrigin: process.env.ALLOWED_ORIGIN || 'http://localhost:5173',
  rateLimitOff: bool(process.env.RATE_LIMIT_OFF, false),
  anthropicKey: process.env.ANTHROPIC_API_KEY || '',
  anthropicModel: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',

  rewards: {
    welcome: 20, // finishing onboarding
    recommendation: 20, // verified recommendation published
    review: 10, // verified review published (lesser than the recommender bonus)
    recommenderBonus: 30, // fixed, paid to the recommender per review on their rec
    maxRewardedReviewsPerRec: 10,
    recommenderDailyCap: 150, // max SP per day from recommenderBonus
  },
  proof: {
    verifiedScore: 0.6,
    maxBillAgeDays: 14,
    validMinutes: 60,
    maxBytes: 6 * 1024 * 1024,
  },
  authenticity: { passScore: 45, velocityPerHour: 5, duplicateHigh: 0.6, duplicateMed: 0.35 },
  otp: { minutes: 10, maxAttempts: 5 },
  sessionDays: 30,
  // Economy: coins (reviews + games) -> points (manual) -> rupees (manual)
  economy: { pointsPerCoin: 5, pointsPerRupee: 200, gameCreditMax: 250, gameDailyCap: 1500 },
  limits: { recText: [40, 600], reviewText: [30, 500], maxRecDishes: 3, maxReviewDishes: 3 },
  enforceCollegeEmail: bool(process.env.ENFORCE_COLLEGE_EMAIL, process.env.NODE_ENV === 'production'),
  allowedEmailSuffixes: (process.env.ALLOWED_EMAIL_SUFFIXES ? process.env.ALLOWED_EMAIL_SUFFIXES.split(',').map((x) => x.trim()) : ['.edu', '.ac.in', '.edu.in', '.ac.uk', '.edu.au', '.ac.nz', '.ac.jp']),

  priceBuckets: [
    { id: 'p1', label: '₹0–100', min: 0, max: 100 },
    { id: 'p2', label: '₹100–300', min: 100, max: 300 },
    { id: 'p3', label: '₹300–600', min: 300, max: 600 },
    { id: 'p4', label: '₹600+', min: 600, max: null },
  ],
  bestFor: [
    { id: 'quick', label: 'Quick bite' },
    { id: 'friends', label: 'Hangout with friends' },
    { id: 'date', label: 'Date night' },
    { id: 'late', label: 'Late-night cravings' },
    { id: 'budget', label: 'Budget meal' },
    { id: 'study', label: 'Study session' },
  ],
  matchOptions: [
    { id: 'yes', label: 'Yes, spot on' },
    { id: 'mostly', label: 'Mostly' },
    { id: 'no', label: 'Not really' },
  ],
}
export const priceLabel = (id) => config.priceBuckets.find((b) => b.id === id)?.label ?? id
export const bestForLabel = (id) => config.bestFor.find((b) => b.id === id)?.label ?? id
