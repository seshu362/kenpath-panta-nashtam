import 'dotenv/config';
import fs from 'fs';
import pg from 'pg';
import { PGlite } from '@electric-sql/pglite';

// Live server: real PostgreSQL. Own computer: PGlite, which is PostgreSQL saved in a folder.
// Both understand the same SQL, so the other files don't need to care.
let pool = null;
let localDb = null;

function openDb() {
  if (process.env.DATABASE_URL) {
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
    pool.on('error', (err) => console.log('Database connection error:', err.message));
  } else {
    localDb = new PGlite(process.env.DATA_FOLDER || 'data');
  }
}

export async function query(sql, values = []) {
  const db = pool || localDb;
  const result = await db.query(sql, values);
  return result.rows;
}

// Runs many queries together. If one fails, nothing is saved.
export async function transaction(work) {
  if (localDb) {
    return localDb.transaction((tx) => {
      return work(async (sql, values = []) => (await tx.query(sql, values)).rows);
    });
  }

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const answer = await work(async (sql, values = []) => (await client.query(sql, values)).rows);
    await client.query('COMMIT');
    return answer;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Call this first, before any query
export async function createTables() {
  openDb();
  const sql = fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
  if (pool) {
    await pool.query(sql);
  } else {
    await localDb.exec(sql);
  }
}

export async function closeDb() {
  if (pool) await pool.end();
  if (localDb) await localDb.close();
}
