/**
 * Global test setup
 * This file runs before all tests
 * Keep this minimal - database-specific setup is in integration tests only
 */
import { afterAll, beforeAll } from 'vitest';

beforeAll(async () => {
  console.log('\n🚀 Starting test suite...\n');
});

afterAll(async () => {
  console.log('\n✅ Test suite completed\n');
});
