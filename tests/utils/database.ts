import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../../src/models/index.js';

let pool: Pool | null = null;
let db: ReturnType<typeof drizzle> | null = null;

export function getDatabase(): ReturnType<typeof drizzle> {
  if (!db || !pool) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL environment variable is not set');
    }

    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });

    db = drizzle(pool, { schema });
  }
  return db;
}

export async function cleanDatabase(): Promise<void> {
  if (!pool) getDatabase();
  if (!pool) throw new Error('Failed to initialize database pool');

  const tables = await pool.query<{ tablename: string }>("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");

  await pool.query('SET session_replication_role = replica');

  for (const { tablename } of tables.rows) {
    if (tablename !== '__drizzle_migrations') {
      await pool.query(`TRUNCATE TABLE "${tablename}" CASCADE`);
    }
  }

  await pool.query('SET session_replication_role = DEFAULT');
}

export async function connectDatabase(): Promise<void> {
  getDatabase();
}

export async function disconnectDatabase(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
    db = null;
  }
}
