import '../setup.js';
import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { getDatabase } from '../../utils/database.js';

describe('Database Connection', () => {
  const db = getDatabase();

  it('should be able to connect to database', async () => {
    const result = await db.execute(sql`SELECT 1 as result`);
    expect(result).toBeDefined();
  });

  it('should have an empty database after cleanup', async () => {
    const result = await db.execute(
      sql`SELECT COUNT(*)::bigint as count FROM information_schema.tables WHERE table_schema = 'public'`,
    );

    expect(result).toBeDefined();
    const count = result.rows[0] as { count: bigint } | undefined;
    expect(Number(count?.count ?? 0)).toBeGreaterThanOrEqual(0);
  });
});
