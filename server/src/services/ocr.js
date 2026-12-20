import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { config } from '../config.js'

let cliAvailable
const hasCli = () => (cliAvailable ??= spawnSync('tesseract', ['--version']).status === 0)

function runCli(file, psm) {
  return new Promise((resolve, reject) => {
    const p = spawn('tesseract', [file, 'stdout', '--psm', String(psm), '-l', 'eng'])
    let out = ''
    p.stdout.on('data', (d) => (out += d))
    p.on('error', reject)
    p.on('close', () => resolve(out))
  })
}

/** Extract raw text. Image only touches a temp file, deleted in finally. Text is never persisted. */
export async function ocrText(buffer) {
  if (hasCli()) {
    const file = path.join(os.tmpdir(), `bill-${crypto.randomUUID()}.img`)
    await fs.writeFile(file, buffer, { mode: 0o600 })
    try {
      let t = await runCli(file, 6)
      if (t.replace(/\s/g, '').length < 12) t += '\n' + (await runCli(file, 11))
      return t
    } finally { await fs.rm(file, { force: true }) }
  }
  const { createWorker } = await import('tesseract.js')
  const worker = await createWorker('eng')
  try { return (await worker.recognize(buffer)).data.text } finally { await worker.terminate() }
}

// ---------- fuzzy matching ----------
const STOP = new Set(['the', 'and', 'restaurant', 'cafe', 'kitchen', 'house', 'bar', 'co', 'pvt', 'ltd', 'of', 'a'])
const norm = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim()

export function lev(a, b) {
  if (a === b) return 0
  const m = a.length, n = b.length
  if (!m || !n) return Math.max(m, n)
  let prev = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    const cur = [i]
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[n]
}
const sim = (a, b) => 1 - lev(a, b) / Math.max(a.length, b.length, 1)

function scoreOne(name, textNorm) {
  const nameNorm = norm(name)
  if (!nameNorm) return 0
  const squashedText = textNorm.replace(/ /g, '')
  if (squashedText.includes(nameNorm.replace(/ /g, ''))) return 1
  const nameTokens = nameNorm.split(' ')
  const textTokens = textNorm.split(' ').filter(Boolean)
  // token-level: each name token vs best OCR token, distinctive tokens weigh more
  let num = 0, den = 0, missing = 0
  for (const t of nameTokens) {
    const w = STOP.has(t) ? 0.25 : 1
    let best = 0
    for (const x of textTokens) if (Math.abs(x.length - t.length) <= 2) best = Math.max(best, sim(t, x))
    if (best < 0.7) best = best * 0.5 // weak token matches are mostly noise
    if (w === 1 && best < 0.5) missing++
    num += w * best; den += w
  }
  // every distinctive word of the name must be present, otherwise a dish like "Masala Dosa" could 'match' "Dosa Docks"
  const tokenScore = den ? Math.min(num / den, missing ? 0.55 : 1) : 0
  // phrase-level: sliding window of the same length, compared as one string (handles split/merged words)
  let phrase = 0
  const k = nameTokens.length
  for (let i = 0; i + 1 <= textTokens.length; i++)
    for (const len of [k - 1, k, k + 1]) if (len >= 1 && i + len <= textTokens.length)
      phrase = Math.max(phrase, sim(nameNorm.replace(/ /g, ''), textTokens.slice(i, i + len).join('')))
  return Math.max(tokenScore, phrase >= 0.8 ? phrase : phrase * 0.7)
}
export function matchRestaurant(text, name, aliases = []) {
  const t = norm(text)
  return Math.min(1, Math.max(...[name, ...aliases].map((n) => scoreOne(n, t))))
}

// ---------- field extraction ----------
const num = (s) => { const v = parseFloat(s.replace(/,/g, '')); return Number.isFinite(v) ? v : null }
export function extractTotal(text) {
  const lines = text.split(/\n/)
  const rank = (l) => (/grand\s*total/i.test(l) ? 3 : /(net\s*(payable|amount)|bill\s*amount|amount\s*(payable|due))/i.test(l) ? 3 : /sub\s*-?\s*total/i.test(l) ? 0 : /\btotal\b/i.test(l) ? 2 : /\bamount\b/i.test(l) ? 1 : 0)
  let best = null
  for (const l of lines) {
    const r = rank(l); if (!r) continue
    const nums = [...l.matchAll(/(\d[\d,]*(?:\.\d{1,2})?)/g)].map((m) => num(m[1])).filter((v) => v != null)
    if (nums.length && (!best || r >= best.r)) best = { r, v: nums[nums.length - 1] }
  }
  return best ? best.v : null
}
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const iso = (y, m, d) => {
  if (y < 100) y += 2000
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d && y >= 2020 && y <= 2100 ? dt.toISOString().slice(0, 10) : null
}
export function extractDate(text) {
  const tries = [
    [/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{4}|\d{2})\b/g, (m) => iso(+m[3], +m[2], +m[1])],
    [/(\d{4})\s*-\s*(\d{1,2})\s*-\s*(\d{1,2})/g, (m) => iso(+m[1], +m[2], +m[3])],
    [/(\d{1,2})\s*[- ]?\s*([A-Za-z]{3})[a-z]*[,.]?\s*[- ]?\s*(\d{4}|\d{2})\b/g, (m) => { const mi = MONTHS.indexOf(m[2].toLowerCase()); return mi < 0 ? null : iso(+m[3], mi + 1, +m[1]) }],
  ]
  for (const [re, f] of tries) for (const m of text.matchAll(re)) { const d = f(m); if (d) return d }
  return null
}
export function extractBillNo(text) {
  const m = text.match(/(?:bill|invoice|inv|receipt)\s*(?:no|number|num|#)\.?\s*[:#\-]?\s*([A-Z0-9][A-Z0-9\-]{2,})/i)
  return m ? m[1].toUpperCase() : null
}

export async function analyzeBill(buffer, restaurant) {
  const text = await ocrText(buffer)
  const score = matchRestaurant(text, restaurant.name, restaurant.aliases || [])
  const date = extractDate(text)
  const ageDays = date ? Math.floor((Date.now() - Date.parse(date + 'T00:00:00Z')) / 86400000) : null
  const issues = []
  let status = score >= config.proof.verifiedScore ? 'verified' : score >= 0.35 ? 'weak' : 'mismatch'
  if (status === 'weak') issues.push('restaurant_name_unclear')
  if (status === 'mismatch') issues.push('restaurant_name_mismatch')
  if (date == null) issues.push('date_not_found')
  if (ageDays != null && ageDays > config.proof.maxBillAgeDays) issues.push('bill_too_old')
  if (ageDays != null && ageDays < -1) issues.push('bill_date_in_future')
  const usable = status === 'verified' && !issues.includes('bill_too_old') && !issues.includes('bill_date_in_future')
  return { status, score: Math.round(score * 100) / 100, total: extractTotal(text), date, ageDays, billNo: extractBillNo(text), issues, usable }
}
