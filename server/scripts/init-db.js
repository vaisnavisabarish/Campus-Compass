import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { pool } from '../src/db.js'
import { seed } from '../db/seed.js'

const dir = path.dirname(fileURLToPath(import.meta.url))
const sql = fs.readFileSync(path.join(dir, '../db/schema.sql'), 'utf8')
await pool.query(sql)
console.log('schema applied')
if (process.argv.includes('--seed')) await seed(pool, { force: process.argv.includes('--force'), samplePosts: process.env.NODE_ENV !== 'production' && !process.argv.includes('--catalog-only') })
await pool.end()
