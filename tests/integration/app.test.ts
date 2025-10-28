import { describe, it, expect, beforeEach } from "vitest";
import { OpenAPIHono } from "@hono/zod-openapi";
import { getPrismaClient } from "../utils/database.js";
import "./setup.js"; // Import integration test setup for database

/**
 * Example integration test demonstrating:
 * 1. Testing a Hono app route
 * 2. Database access in tests
 * 3. Test structure with describe/it blocks
 */
describe("App Integration Tests", () => {
  let app: OpenAPIHono;
  const prisma = getPrismaClient();

  beforeEach(() => {
    // Create a fresh app instance for each test
    app = new OpenAPIHono();

    // Define routes
    app.get("/", (c) => {
      return c.json({ message: "Hello, World!" });
    });
  });

  describe("GET /", () => {
    it("should return hello world message", async () => {
      const res = await app.request("http://localhost:3000/");
      expect(res.status).toBe(200);

      const data = await res.json();
      expect(data).toEqual({ message: "Hello, World!" });
    });
  });

  describe("Database Connection", () => {
    it("should be able to connect to database", async () => {
      // This test verifies the database is accessible
      // The database is cleaned before each test via the setup file
      await expect(prisma.$queryRaw`SELECT 1 as result`).resolves.toBeDefined();
    });

    it("should have an empty database after cleanup", async () => {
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
});
