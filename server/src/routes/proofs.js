import crypto from 'node:crypto'
import { Router } from 'express'
import multer from 'multer'
import { config } from '../config.js'
import { query } from '../db.js'
import { ApiError, hmac, requireOnboarded, sha256 } from '../auth.js'
import { proofLimiter } from '../limits.js'
import { analyzeBill } from '../services/ocr.js'

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: config.proof.maxBytes, files: 1 } })
const r = Router()

function isImage(b) {
  if (b.length < 12) return false
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return true // jpeg
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return true // png
  return b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'
}

r.post('/proofs', requireOnboarded, proofLimiter, upload.single('image'), async (req, res) => {
  const restaurantId = Number(req.body?.restaurantId)
  if (!req.file || !isImage(req.file.buffer)) throw new ApiError(400, 'invalid_image', 'Upload a JPEG, PNG or WebP photo of your bill (max 6 MB).')
  const { rows } = await query('SELECT id, name, aliases FROM restaurants WHERE id=$1', [restaurantId || 0])
  if (!rows[0]) throw new ApiError(404, 'restaurant_not_found', 'Choose a restaurant first.')
  const restaurant = rows[0]
  const imageHash = sha256(req.file.buffer)
  const dupImg = await query('SELECT 1 FROM proofs WHERE image_hash=$1 AND usable LIMIT 1', [imageHash])
  if (dupImg.rows[0]) throw new ApiError(409, 'duplicate_bill', 'This bill has already been used.')

  const a = await analyzeBill(req.file.buffer, restaurant)
  const billKey = a.billNo && a.date ? hmac(`${restaurant.id}|${a.billNo}|${a.date}`) : null
  if (billKey && a.usable) {
    const dup = await query('SELECT 1 FROM proofs WHERE bill_key_hash=$1 AND usable LIMIT 1', [billKey])
    if (dup.rows[0]) throw new ApiError(409, 'duplicate_bill', 'This bill has already been used.')
  }
  const id = crypto.randomUUID()
  await query(
    `INSERT INTO proofs(id,user_id,restaurant_id,image_hash,bill_key_hash,status,score,total,bill_date,usable) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [id, req.user.id, restaurant.id, imageHash, a.usable ? billKey : null, a.status, a.score, a.total, a.date, a.usable])
  res.status(201).json({
    proofId: id, status: a.status, score: a.score, restaurantName: restaurant.name,
    extracted: { total: a.total, date: a.date, billAgeDays: a.ageDays },
    issues: a.issues, usable: a.usable,
  })
})

/** Locks a usable, unexpired proof owned by the user for this restaurant. Call inside the publish transaction. */
export async function consumeProof(client, proofId, userId, restaurantId) {
  const { rows } = await client.query(
    `UPDATE proofs SET consumed=true WHERE id=$1 AND user_id=$2 AND restaurant_id=$3 AND usable AND NOT consumed AND created_at > now() - ($4 || ' minutes')::interval RETURNING id`,
    [String(proofId || '').match(/^[0-9a-f-]{36}$/i) ? proofId : '00000000-0000-0000-0000-000000000000', userId, restaurantId, String(config.proof.validMinutes)])
  if (!rows[0]) throw new ApiError(400, 'invalid_proof', 'Your bill proof is missing, already used, expired or for a different restaurant. Upload it again.')
}
export default r
