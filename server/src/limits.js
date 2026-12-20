import { rateLimit } from 'express-rate-limit'
import { config } from './config.js'

const mk = (windowMs, limit, error) => rateLimit({
  windowMs, limit, standardHeaders: true, legacyHeaders: false,
  skip: () => config.rateLimitOff,
  handler: (_req, res) => res.status(429).json({ error, message: 'Too many attempts. Please slow down and try again later.' }),
})
export const authLimiter = mk(15 * 60 * 1000, 20, 'rate_limited')
export const proofLimiter = mk(60 * 60 * 1000, 30, 'rate_limited')
export const publishLimiter = mk(60 * 60 * 1000, 30, 'rate_limited')
