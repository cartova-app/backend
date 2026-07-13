/**
 * Global test setup
 * This file runs before all tests
 * Keep this minimal - database-specific setup is in integration tests only
 */
import { afterAll, beforeAll } from 'vitest';

process.env.GOOGLE_CLIENT_ID ??= 'test-google-client-id';
process.env.GOOGLE_CLIENT_SECRET ??= 'test-google-client-secret';
process.env.FACEBOOK_CLIENT_ID ??= 'test-facebook-client-id';
process.env.FACEBOOK_CLIENT_SECRET ??= 'test-facebook-client-secret';

beforeAll(async () => {
  console.log('\n🚀 Starting test suite...\n');
});

afterAll(async () => {
  console.log('\n✅ Test suite completed\n');
});
