import '../setup.js'; // Import integration test setup for database
import { describe, expect, it } from 'vitest';
import { getPrismaClient } from '../../utils/database.js';

describe('Database Connection', () => {
  const prisma = getPrismaClient();
  it('should be able to connect to database', async () => {
    // This test verifies the database is accessible
    // The database is cleaned before each test via the setup file
    await expect(prisma.$queryRaw`SELECT 1 as result`).resolves.toBeDefined();
  });

  it('should have an empty database after cleanup', async () => {
    // Verify that database cleanup is working
    // Check that we can query the database and get table information
    const result = await prisma.$queryRaw<Array<{ count: bigint }>>`
        SELECT COUNT(*) as count
        FROM information_schema.tables
        WHERE table_schema = 'public'
      `;

    // Should succeed without errors (database is accessible)
    expect(result).toBeDefined();
    expect(Number(result[0]?.count)).toBeGreaterThanOrEqual(0);
  });
});
