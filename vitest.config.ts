import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    // Run tests sequentially (in band)
    pool: "forks",
    poolOptions: {
      forks: {
        singleFork: true,
      },
    },

    // Test environment
    environment: "node",

    // Setup files to run before each test file
    setupFiles: ["./tests/setup.ts"],

    // Global test timeout
    testTimeout: 10000,

    // Hook timeout (beforeAll, afterAll, beforeEach, afterEach)
    hookTimeout: 30000,

    // Coverage configuration
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      exclude: ["node_modules/**", "dist/**", "src/generated/**", "tests/**"],
    },

    // Include test files
    include: ["tests/**/*.test.ts"],

    // Exclude patterns
    exclude: ["node_modules/**", "dist/**", ".idea/**", ".git/**", ".cache/**"],

    // Use threads: false for better compatibility with some libraries
    threads: false,
  },

  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@tests": path.resolve(__dirname, "./tests"),
    },
  },
});
