import { config } from '../config.js'
import { query } from '../db.js'

const STOPWORDS = new Set('the a an and or but is are was were be been it its this that these those i we you they he she of to in on at for with from as by so very really just have has had my our your their me us them there here also too than then when what which who will would can could should not no yes do did does done get got'.split(' '))
// Generic hype that tells a reader nothing (Indian-English friendly)
const HYPE = ['must visit', 'must try', 'highly recommended', 'highly recommend', 'best ever', 'best food ever', 'best in town', 'best restaurant', 'amazing', 'awesome', 'superb', 'fantastic', 'excellent', 'mind blowing', 'mindblowing', 'osm', 'five star', '5 star', 'worth it', 'loved it', 'love it', 'just wow', 'top class', 'top notch', 'lajawab', 'paisa vasool']
// Words that signal real, checkable detail
const DETAIL = ['spicy', 'mild', 'crispy', 'crunchy', 'soft', 'sweet', 'salty', 'sour', 'tangy', 'cheesy', 'creamy', 'smoky', 'greasy', 'oily', 'bland', 'fresh', 'stale', 'hot', 'cold', 'warm', 'juicy', 'dry', 'chewy', 'gravy', 'crust', 'flavour', 'flavor', 'taste', 'tasty', 'yummy', 'portion', 'portions', 'quantity', 'queue', 'wait', 'waiting', 'crowd', 'crowded', 'service', 'staff', 'waiter', 'price', 'priced', 'cheap', 'pricey', 'expensive', 'rs', 'rupees', 'ambience', 'ambiance', 'seating', 'wifi', 'ac', 'parking', 'delivery', 'takeaway', 'combo', 'thali', 'sauce', 'chutney', 'filling', 'light', 'heavy', 'stuffed', 'buttery', 'aroma', 'rice', 'bread', 'size', 'clean', 'noisy', 'quiet', 'lunch', 'dinner', 'breakfast', 'evening', 'night', 'minutes', 'mins', 'order', 'ordered', 'tried', 'shared']
const POS = ['good', 'great', 'amazing', 'awesome', 'tasty', 'yummy', 'delicious', 'love', 'loved', 'best', 'perfect', 'fresh', 'superb', 'excellent', 'recommend', 'worth', 'friendly', 'crispy']
const NEG = ['bad', 'worst', 'terrible', 'awful', 'disgusting', 'stale', 'bland', 'rude', 'overpriced', 'waste', 'poor', 'cold', 'raw', 'dirty', 'slow', 'avoid', 'hair', 'sick', 'greasy', 'tasteless']
const PROMO = /(https?:\/\/|www\.|\.com\b|\.in\b|whatsapp|telegram|insta(gram)?\b|dm me|call me|contact me|promo ?code|discount code|coupon code|follow me|click here|subscribe|referral)/i
const PHONE = /(\+?\d[\d\s-]{8,}\d)/
const KEYBOARD = ['asdf', 'sdfg', 'dfgh', 'qwer', 'wert', 'erty', 'rtyu', 'zxcv', 'xcvb', 'hjkl', 'ghjk', 'uiop', 'qaz', 'wsx']

const words = (t) => t.toLowerCase().replace(/[^a-z0-9'₹\s]/g, ' ').split(/\s+/).filter(Boolean)
const shingles = (ws, k = 3) => { const s = new Set(); for (let i = 0; i + k <= ws.length; i++) s.add(ws.slice(i, i + k).join(' ')); return s }
const jaccard = (a, b) => { if (!a.size || !b.size) return 0; let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i) }
const sev = (p) => (p >= 30 ? 'high' : p >= 15 ? 'med' : 'low')

function isGibberish(w) {
  if (w.length < 4 || /\d/.test(w)) return false
  const v = (w.match(/[aeiou]/g) || []).length / w.length
  return v < 0.2 || v > 0.8 || KEYBOARD.some((k) => w.includes(k)) || /(.)\1{3,}/.test(w) || /[^aeiou]{6,}/.test(w)
}

export function heuristics({ text, rating, dishNames = [], existingTexts = [], recentPosts = 0 }) {
  const flags = []
  let score = 100
  const hardFail = []
  const add = (code, label, penalty, hard = false) => { score -= penalty; flags.push({ code, label, severity: sev(penalty) }); if (hard) hardFail.push(code) }
  const t = String(text || '').trim()
  const lower = t.toLowerCase()
  const ws = words(t)
  const n = ws.length

  if (n < 3) add('too_short', 'Only a word or two – tell others what you actually ate and how it was', 75)
  else if (n < 6) add('too_short', 'Very short – add a few specifics', 50)
  else if (n < 12) add('short', 'On the short side – a little more detail builds trust', 15)

  const content = ws.filter((w) => !STOPWORDS.has(w))
  if (n >= 6) {
    const ratio = new Set(ws).size / n
    if (ratio < 0.5) add('low_variety', 'Same words repeated over and over', 30)
    else if (ratio < 0.65) add('low_variety', 'Quite repetitive wording', 12)
  }
  const freq = {}
  for (const w of content) freq[w] = (freq[w] || 0) + 1
  const bigrams = {}
  for (let i = 0; i + 2 <= ws.length; i++) { const b = ws[i] + ' ' + ws[i + 1]; bigrams[b] = (bigrams[b] || 0) + 1 }
  const maxFreq = Math.max(0, ...Object.values(freq))
  const repeatedWord = n >= 4 && maxFreq >= 3 && maxFreq / Math.max(content.length, 1) > 0.3
  const repeatedBigram = n >= 8 && Object.entries(bigrams).some(([b, c]) => c >= 2 && b.split(' ').some((w) => !STOPWORDS.has(w)))
  if (repeatedWord || repeatedBigram) add('repeated_phrases', 'Repeats the same word or phrase several times', 30)

  const hype = HYPE.filter((h) => lower.includes(h))
  if (hype.length) add('generic_hype', `Generic praise without substance ("${hype.slice(0, 2).join('", "')}")`, Math.min(24, hype.length * 8))

  const excl = (t.match(/[!]/g) || []).length
  if (excl >= 3) add('exclamation_spam', 'Lots of exclamation marks', 15)
  const letters = t.replace(/[^A-Za-z]/g, '')
  if (letters.length >= 10 && (t.match(/[A-Z]/g) || []).length / letters.length > 0.4) add('all_caps', 'Shouting in CAPITALS', 15)

  const gib = ws.filter(isGibberish)
  if (gib.length && gib.length / n >= 0.3) add('gibberish', 'Looks like random keyboard text', 60, true)

  if (PROMO.test(t) || PHONE.test(t)) add('contact_or_promo', 'Contains a link, phone number or promotional wording', 45, true)

  const dishTokens = new Set(dishNames.flatMap((d) => words(d)).filter((w) => w.length >= 4 && !STOPWORDS.has(w)))
  const specifics = ws.filter((w) => DETAIL.includes(w) || dishTokens.has(w) || /^₹?\d{2,4}$/.test(w)).length
  if (specifics === 0) add('no_detail', 'No concrete detail – mention a dish, taste, price, portion or service', 20)

  if (existingTexts.length && n >= 1) {
    const mine = shingles(ws)
    const norm = ws.join(' ')
    let best = 0
    for (const e of existingTexts) {
      const ew = words(e)
      const j = mine.size ? jaccard(mine, shingles(ew)) : ew.join(' ') === norm ? 1 : 0
      if (j > best) best = j
    }
    if (best >= config.authenticity.duplicateHigh) add('duplicate_text', 'Almost identical to something already posted', 65, true)
    else if (best >= config.authenticity.duplicateMed) add('similar_text', 'Very similar to an existing post', 25)
  }

  const pos = ws.filter((w) => POS.includes(w)).length, neg = ws.filter((w) => NEG.includes(w)).length
  if (rating >= 4 && neg >= 2 && neg > pos) add('rating_mismatch', 'High rating but the text sounds negative', 20)
  if (rating <= 2 && pos >= 2 && pos > neg) add('rating_mismatch', 'Low rating but the text sounds positive', 20)

  if (recentPosts >= config.authenticity.velocityPerHour) add('posting_velocity', 'Many posts in the last hour', 25)

  score = Math.max(0, Math.min(100, score))
  if (hardFail.length) score = Math.min(score, 30)
  return { score, flags }
}

async function llmOpinion({ text, rating, restaurantName, dishNames }) {
  if (!config.anthropicKey) return null
  try {
    const ctl = AbortSignal.timeout(8000)
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal: ctl,
      headers: { 'x-api-key': config.anthropicKey, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: config.anthropicModel, max_tokens: 200,
        system: 'You detect fake, paid, copy-pasted or bot-written restaurant reviews written by college students. Judge only the text. Reply with JSON only: {"authenticity":0-100,"reason":"<12 words"}. 100 = clearly genuine first-hand experience with concrete details; 0 = obviously fake, generic, promotional or gibberish.',
        messages: [{ role: 'user', content: JSON.stringify({ restaurant: restaurantName, dishes: dishNames, rating, review: text }) }],
      }),
    })
    if (!res.ok) return null
    const j = await res.json()
    const m = String(j.content?.[0]?.text || '').match(/\{[\s\S]*\}/)
    const o = m ? JSON.parse(m[0]) : null
    return o && Number.isFinite(o.authenticity) ? { score: Math.max(0, Math.min(100, o.authenticity)), reason: String(o.reason || '').slice(0, 120) } : null
  } catch { return null }
}

/** Full check: heuristics + DB context (+ optional LLM). */
export async function checkAuthenticity({ userId, text, rating, restaurantId, restaurantName, dishNames }) {
  const [{ rows: existing }, { rows: velo }] = await Promise.all([
    query(`(SELECT text FROM recommendations WHERE restaurant_id=$1 ORDER BY id DESC LIMIT 300)
           UNION ALL (SELECT v.text FROM reviews v JOIN recommendations r ON r.id=v.rec_id WHERE r.restaurant_id=$1 ORDER BY v.id DESC LIMIT 300)
           UNION ALL (SELECT text FROM recommendations ORDER BY id DESC LIMIT 200)
           UNION ALL (SELECT text FROM reviews ORDER BY id DESC LIMIT 200)`, [restaurantId ?? 0]),
    userId ? query(`SELECT (SELECT count(*) FROM recommendations WHERE user_id=$1 AND created_at>now()-interval '1 hour') + (SELECT count(*) FROM reviews WHERE user_id=$1 AND created_at>now()-interval '1 hour') AS c`, [userId]) : { rows: [{ c: 0 }] },
  ])
  const h = heuristics({ text, rating, dishNames, existingTexts: existing.map((r) => r.text), recentPosts: velo[0].c })
  let { score } = h
  const flags = [...h.flags]
  let engine = 'heuristic'
  const llm = await llmOpinion({ text, rating, restaurantName, dishNames })
  if (llm) {
    engine = 'heuristic+llm'
    score = Math.round(0.6 * score + 0.4 * llm.score)
    if (llm.score < 40) flags.push({ code: 'ai_judgement', label: `AI reviewer: ${llm.reason || 'reads as inauthentic'}`, severity: 'high' })
    if (flags.some((f) => ['gibberish', 'contact_or_promo', 'duplicate_text'].includes(f.code))) score = Math.min(score, 30)
  }
  return { score, verdict: score >= config.authenticity.passScore ? 'pass' : 'fail', flags, engine }
}
