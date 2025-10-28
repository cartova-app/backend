import { vi } from "vitest";
import type { PrismaClient } from "../../src/generated/prisma/client.js";

/**
 * Creates a mocked PrismaClient for testing
 * Useful for unit tests where you want to mock database calls
 */
export function createMockPrismaClient(): PrismaClient {
  return {
    $connect: vi.fn().mockResolvedValue(undefined),
    $disconnect: vi.fn().mockResolvedValue(undefined),
    $executeRaw: vi.fn(),
    $executeRawUnsafe: vi.fn(),
    $queryRaw: vi.fn(),
    $queryRawUnsafe: vi.fn(),
    $transaction: vi.fn(),
    // Add more model mocks as needed for your schema
    // Example:
    // user: {
    //   create: vi.fn(),
    //   findMany: vi.fn(),
    //   findUnique: vi.fn(),
    //   update: vi.fn(),
    //   delete: vi.fn(),
    // },
  } as unknown as PrismaClient;
}
