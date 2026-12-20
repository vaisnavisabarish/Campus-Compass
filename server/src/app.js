import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import multer from 'multer'
import { config } from './config.js'
import { ApiError } from './auth.js'
import account from './routes/account.js'
import catalog from './routes/catalog.js'
import proofs from './routes/proofs.js'
import recs from './routes/recommendations.js'
import wallet from './routes/wallet.js'

export function createApp() {
  const app = express()
  app.disable('x-powered-by')
  app.set('trust proxy', 1)
  app.use(helmet({ contentSecurityPolicy: { directives: {
    defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'], imgSrc: ["'self'", 'data:', 'blob:'], connectSrc: ["'self'"], objectSrc: ["'none'"], frameAncestors: ["'none'"],
  } } }))
  app.use(cors({ origin: config.allowedOrigin.split(','), allowedHeaders: ['Authorization', 'Content-Type'] }))
  app.use(express.json({ limit: '50kb' }))
  app.get('/api/health', (_q, res) => res.json({ ok: true }))
  // order matters: /recommendations/mine before /recommendations/:id
  app.use('/api', account, catalog, proofs, recs, wallet)
  app.use('/api', (_q, res) => res.status(404).json({ error: 'not_found', message: 'No such endpoint.' }))
  app.use((err, _req, res, _next) => {
    if (err instanceof ApiError) return res.status(err.status).json({ error: err.error, message: err.message, ...err.extra })
    if (err instanceof multer.MulterError) return res.status(400).json({ error: 'invalid_image', message: err.code === 'LIMIT_FILE_SIZE' ? 'Image is larger than 6 MB.' : 'Upload a single image.' })
    if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'bad_json', message: 'Invalid JSON.' })
    console.error(err)
    res.status(500).json({ error: 'server_error', message: 'Something went wrong on our side.' })
  })
  // One-server deployment: serve the built React app (npm run build at the repo root) and fall back to index.html.
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../dist')
  if (fs.existsSync(path.join(dist, 'index.html'))) {
    app.use(express.static(dist, { index: false, maxAge: '1h' }))
    app.get(/^(?!\/api).*/, (_q, res) => res.sendFile(path.join(dist, 'index.html')))
  }
  return app
}
