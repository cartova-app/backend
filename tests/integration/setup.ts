/**
 * Integration test setup
 * This setup is specific to integration tests that need database access
 */
import { afterAll, beforeAll, beforeEach } from 'vitest';
import {
  cleanDatabase,
  connectDatabase,
  disconnectDatabase,
} from '../utils/database.js';

/**
 * Setup database connection before all integration tests
 */
beforeAll(async () => {
  console.log('  📦 Connecting to test database...');
  await connectDatabase();
}, 30000); // 30 second timeout for connection

/**
 * Clean database before each integration test
 * This ensures each test starts with a clean state
 */
beforeEach(async () => {
  await cleanDatabase();
}, 30000); // 30 second timeout for cleanup

/**
 * Disconnect from database after all integration tests
 */
afterAll(async () => {
  console.log('  🔌 Disconnecting from test database...');
  await disconnectDatabase();
}, 30000); // 30 second timeout for disconnection
