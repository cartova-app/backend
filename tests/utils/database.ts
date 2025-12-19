import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client.js';
import ServiceRunner from './service-runner.js';

let prisma: PrismaClient | null = null;

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
});

/**
 * Get or create a singleton PrismaClient instance for testing
 */
export function getPrismaClient(): PrismaClient {
  if (!prisma) {
    prisma = new PrismaClient({ adapter });
  }
  return prisma;
}

/**
 * Reset the database by running migrations
 * This will drop all data and recreate the schema
 */
export async function resetDatabase(): Promise<void> {
  try {
    // Run prisma migrate reset programmatically
    const resetServiceRunner = new ServiceRunner('db:reset');
    await resetServiceRunner.run();
    console.log('✓ Database reset successfully');
  } catch (error) {
    console.error('Failed to reset database:', error);
    throw error;
  }
}

/**
 * Clean all data from database tables without dropping the schema
 * This is faster than a full reset for tests
 */
export async function cleanDatabase(): Promise<void> {
  const client = getPrismaClient();

  try {
    // Get all table names from the database
    const tables = await client.$queryRaw<Array<{ tablename: string }>>`
      SELECT tablename FROM pg_tables WHERE schemaname = 'public'
    `;

    // Disable foreign key checks
    await client.$executeRawUnsafe('SET session_replication_role = replica;');

    // Truncate all tables
    for (const { tablename } of tables) {
      if (tablename !== '_prisma_migrations') {
        await client.$executeRawUnsafe(`TRUNCATE TABLE "${tablename}" CASCADE;`);
      }
    }

    // Re-enable foreign key checks
    await client.$executeRawUnsafe('SET session_replication_role = DEFAULT;');

    console.log('✓ Database cleaned successfully');
  } catch (error) {
    console.error('Failed to clean database:', error);
    throw error;
  }
}

/**
 * Disconnect from the database
 */
export async function disconnectDatabase(): Promise<void> {
  if (prisma) {
    await prisma.$disconnect();
    prisma = null;
  }
}

/**
 * Connect to the database and verify connection
 */
export async function connectDatabase(): Promise<void> {
  const client = getPrismaClient();
  try {
    await client.$connect();
    console.log('✓ Database connected successfully');
  } catch (error) {
    console.error('Failed to connect to database:', error);
    throw error;
  }
}
