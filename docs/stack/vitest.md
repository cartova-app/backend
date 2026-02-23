# Vitest

> A blazing fast unit test framework powered by Vite.

## Overview

[Vitest](https://vitest.dev) is our testing framework, chosen for its speed, native ESM support, and Jest-compatible API that makes it easy for developers to adopt.

## Why Vitest?

### Philosophy: Speed and Simplicity

Vitest is built on modern foundations:

| Feature | Jest | Vitest |
|---------|------|--------|
| **ESM Support** | Partial/complex | Native |
| **TypeScript** | Via babel/transform | Native via esbuild |
| **Watch Mode** | Slow rebuild | Instant HMR |
| **Config Language** | JavaScript | TypeScript native |
| **Parallel Tests** | Yes | Yes, with isolation |
| **Browser Mode** | JSDOM only | Real browser support |

### Performance Characteristics

- **Fast cold starts**: No babel transpilation overhead
- **Smart watch mode**: Only re-runs affected tests
- **Parallel by default**: Full CPU utilization
- **Shared config**: Reuse Vite config when applicable

## Implementation in Cartova

### Configuration

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Run tests sequentially (important for database tests)
    pool: 'forks',
    fileParallelism: false,

    // Test environment
    environment: 'node',

    // Global test APIs (describe, it, expect)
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
      exclude: [
        'node_modules/**',
        'dist/**',
        'src/generated/**',
        'tests/**',
      ],
    },

    // Include test files
    include: ['tests/**/*.test.ts'],

    // Exclude patterns
    exclude: [
      'node_modules/**',
      'dist/**',
      '.idea/**',
      '.git/**',
      '.cache/**',
    ],
  },
});
```

### Key Configuration Choices

| Setting | Value | Rationale |
|---------|-------|-----------|
| **pool: 'forks'** | Process isolation | Database tests don't share state |
| **fileParallelism: false** | Sequential files | Prevents database race conditions |
| **globals: true** | Import-free API | Less boilerplate in tests |
| **setupFiles** | `./tests/setup.ts` | Database cleanup between tests |

### Setup File

```typescript
// tests/setup.ts
import { beforeEach, afterAll } from 'vitest';
import { sql } from 'drizzle-orm';
import { db } from '../src/lib/db';

// Clean database before each test
beforeEach(async () => {
  // Truncate all tables in correct order (respecting foreign keys)
  await db.execute(sql`TRUNCATE TABLE product_categories CASCADE`);
  await db.execute(sql`TRUNCATE TABLE products CASCADE`);
  await db.execute(sql`TRUNCATE TABLE categories CASCADE`);
  await db.execute(sql`TRUNCATE TABLE stores CASCADE`);
  await db.execute(sql`TRUNCATE TABLE members CASCADE`);
  await db.execute(sql`TRUNCATE TABLE organizations CASCADE`);
  await db.execute(sql`TRUNCATE TABLE sessions CASCADE`);
  await db.execute(sql`TRUNCATE TABLE users CASCADE`);
});

// Close database connection after all tests
afterAll(async () => {
  await db.$client.end();
});
```

### NPM Scripts

```json
// package.json
{
  "scripts": {
    "pretest": "dotenv -e .env.test -- pnpm drizzle-kit push --config drizzle.test.config.ts",
    "test": "dotenv -e .env.test -- vitest",
    "test:ui": "dotenv -e .env.test -- vitest --ui",
    "test:coverage": "dotenv -e .env.test -- vitest --coverage"
  }
}
```

**Script Breakdown:**

| Script | Description |
|--------|-------------|
| `pretest` | Sync database schema before tests |
| `test` | Run tests in watch mode |
| `test:ui` | Open Vitest UI browser |
| `test:coverage` | Generate coverage report |

### Test Environment

```env
# .env.test
DATABASE_URL=postgresql://user:password@localhost:5432/cartova_test
# Use a separate test database!
```

## Writing Tests

### Test Structure

```
tests/
├── integration/           # API and database tests
│   ├── stores.test.ts
│   ├── products.test.ts
│   ├── categories.test.ts
│   └── auth.test.ts
├── utils/                 # Test utilities
│   ├── database.ts
│   ├── auth.ts
│   └── factories.ts
├── setup.ts              # Global setup
└── README.md             # Testing documentation
```

### Integration Test Example

```typescript
// tests/integration/stores.test.ts
import { describe, it, expect, beforeEach } from 'vitest';
import app from '../../src/app';
import { createTestUser, createTestOrganization } from '../utils/auth';
import { db } from '../../src/lib/db';
import { stores } from '../../src/models';

describe('Stores API', () => {
  let authHeaders: Headers;
  let organizationId: string;

  beforeEach(async () => {
    // Create authenticated user with organization
    const { headers, organization } = await createTestUser();
    authHeaders = headers;
    organizationId = organization.id;
  });

  describe('GET /api/dashboard/stores', () => {
    it('should return empty array when no stores exist', async () => {
      const res = await app.request('/api/dashboard/stores', {
        headers: authHeaders,
      });

      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.items).toEqual([]);
      expect(data.meta.total).toBe(0);
    });

    it('should return stores for the organization', async () => {
      // Arrange: Create a store
      await db.insert(stores).values({
        name: 'Test Store',
        organizationId,
      });

      // Act
      const res = await app.request('/api/dashboard/stores', {
        headers: authHeaders,
      });

      // Assert
      expect(res.status).toBe(200);
      const data = await res.json();
      expect(data.items).toHaveLength(1);
      expect(data.items[0].name).toBe('Test Store');
    });
  });

  describe('POST /api/dashboard/stores', () => {
    it('should create a new store', async () => {
      const res = await app.request('/api/dashboard/stores', {
        method: 'POST',
        headers: {
          ...Object.fromEntries(authHeaders),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'New Store',
          description: 'A test store',
        }),
      });

      expect(res.status).toBe(201);
      const store = await res.json();
      expect(store.name).toBe('New Store');
      expect(store.id).toBeDefined();
    });

    it('should reject invalid input', async () => {
      const res = await app.request('/api/dashboard/stores', {
        method: 'POST',
        headers: {
          ...Object.fromEntries(authHeaders),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          // Missing required 'name' field
          description: 'Invalid store',
        }),
      });

      expect(res.status).toBe(422);
    });
  });

  describe('DELETE /api/dashboard/stores/:storeId', () => {
    it('should require authentication', async () => {
      const res = await app.request('/api/dashboard/stores/some-id', {
        method: 'DELETE',
        // No auth headers
      });

      expect(res.status).toBe(401);
    });
  });
});
```

### Test Utilities

```typescript
// tests/utils/auth.ts
import { auth } from '../../src/lib/auth';
import { db } from '../../src/lib/db';
import { organizations, members, users } from '../../src/models';

export async function createTestUser(overrides = {}) {
  // Create user
  const [user] = await db.insert(users).values({
    id: crypto.randomUUID(),
    name: 'Test User',
    email: `test-${crypto.randomUUID()}@example.com`,
    ...overrides,
  }).returning();

  // Create organization
  const [organization] = await db.insert(organizations).values({
    id: crypto.randomUUID(),
    name: 'Test Organization',
    slug: `test-org-${crypto.randomUUID()}`,
  }).returning();

  // Add user as owner
  await db.insert(members).values({
    id: crypto.randomUUID(),
    userId: user.id,
    organizationId: organization.id,
    role: 'owner',
  });

  // Create session and get auth headers
  const session = await auth.api.createSession({
    userId: user.id,
    activeOrganizationId: organization.id,
  });

  const headers = new Headers({
    Cookie: `session=${session.token}`,
  });

  return { user, organization, headers };
}
```

```typescript
// tests/utils/factories.ts
import { db } from '../../src/lib/db';
import { stores, products, categories } from '../../src/models';

export async function createStore(organizationId: string, overrides = {}) {
  const [store] = await db.insert(stores).values({
    name: 'Test Store',
    organizationId,
    ...overrides,
  }).returning();
  
  return store;
}

export async function createProduct(storeId: string, creatorId: string, overrides = {}) {
  const [product] = await db.insert(products).values({
    name: 'Test Product',
    price: 99.99,
    quantity: 10,
    storeId,
    creatorId,
    ...overrides,
  }).returning();
  
  return product;
}
```

## Testing Patterns

### Arrange-Act-Assert

```typescript
it('should update product price', async () => {
  // Arrange
  const product = await createProduct(store.id, user.id, { price: 50 });

  // Act
  const res = await app.request(`/api/.../products/${product.id}`, {
    method: 'PUT',
    body: JSON.stringify({ price: 75 }),
  });

  // Assert
  expect(res.status).toBe(200);
  const updated = await res.json();
  expect(updated.price).toBe(75);
});
```

### Testing Errors

```typescript
it('should return 404 for non-existent product', async () => {
  const res = await app.request('/api/.../products/non-existent-id', {
    headers: authHeaders,
  });

  expect(res.status).toBe(404);
  const error = await res.json();
  expect(error.message).toContain('not found');
});
```

### Testing Authorization

```typescript
describe('Authorization', () => {
  it('should forbid members from deleting', async () => {
    // Create user with 'member' role (not owner/admin)
    const { headers } = await createTestUser({ role: 'member' });

    const res = await app.request('/api/.../stores/1', {
      method: 'DELETE',
      headers,
    });

    expect(res.status).toBe(403);
  });
});
```

## Commands

```bash
# Run all tests once
pnpm test run

# Run tests in watch mode (default)
pnpm test

# Run specific test file
pnpm test stores

# Run tests matching pattern
pnpm test -t "should create"

# Open UI
pnpm test:ui

# Generate coverage
pnpm test:coverage
```

## Best Practices

### 1. Isolate Database Tests

```typescript
// vitest.config.ts
{
  pool: 'forks',           // Process isolation
  fileParallelism: false,  // Sequential execution
}
```

### 2. Clean State Between Tests

```typescript
beforeEach(async () => {
  await cleanDatabase();
});
```

### 3. Use Factories for Test Data

```typescript
// ✅ Factory: consistent, reusable
const product = await createProduct(storeId, userId);

// ❌ Inline: repetitive, easy to forget fields
const [product] = await db.insert(products).values({
  id: '...',
  name: '...',
  // ...10 more fields
});
```

### 4. Test Behavior, Not Implementation

```typescript
// ✅ Test the API contract
expect(res.status).toBe(200);
expect(data.name).toBe('Expected Name');

// ❌ Test internal implementation
expect(mockService).toHaveBeenCalledWith(expect.objectContaining({...}));
```

### 5. Descriptive Test Names

```typescript
// ✅ Describes behavior
it('should return 401 when authentication is missing')
it('should create store with default currency when not specified')

// ❌ Vague
it('works')
it('test store creation')
```

## Resources

- [Vitest Documentation](https://vitest.dev)
- [Testing Best Practices](https://vitest.dev/guide/testing-types)
- [Coverage Reports](https://vitest.dev/guide/coverage)

---

*Next: [React Email + Resend](./email.md) — Beautiful transactional emails*
