import pg from 'pg'
import { config } from './config.js'

pg.types.setTypeParser(20, (v) => Number(v)) // bigint -> number (counts, sums)
pg.types.setTypeParser(1700, (v) => Number(v)) // numeric -> number
export const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 10 })
export const query = (text, params) => pool.query(text, params)

/** Runs fn inside a transaction; rolls back on any throw. */
export async function tx(fn) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const out = await fn(client)
    await client.query('COMMIT')
    return out
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {})
    throw e
  } finally {
    client.release()
  }
}
