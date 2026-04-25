import { sql } from 'drizzle-orm';
import { db } from '../lib/db.js';

async function reset() {
  try {
    console.log('Resetting database...');
    // Drop all tables in the public schema
    await db.execute(sql`DROP SCHEMA public CASCADE;`);
    await db.execute(sql`CREATE SCHEMA public;`);
    await db.execute(sql`GRANT ALL ON SCHEMA public TO postgres;`);
    await db.execute(sql`GRANT ALL ON SCHEMA public TO public;`);
    console.log('Database reset successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Failed to reset database:', error);
    process.exit(1);
  }
}

reset();
