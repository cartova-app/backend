import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Run tests sequentially (in band)
    pool: 'forks',

    fileParallelism: false,

    // Test environment
    environment: 'node',

    globals: true,

    // Setup files to run before each test file
    setupFiles: ['./tests/setup.ts'],

    // Global test timeout
    testTimeout: 10000,

    // Hook timeout (beforeAll, afterAll, beforeEach, afterEach)
    hookTimeout: 30000,

    // Coverage configuration
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/**', 'dist/**', 'src/generated/**', 'tests/**'],
    },

    // Include test files
    include: ['tests/**/*.test.ts'],

    // Exclude patterns
    exclude: ['node_modules/**', 'dist/**', '.idea/**', '.git/**', '.cache/**'],
  },
});
