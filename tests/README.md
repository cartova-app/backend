# Test Suite Documentation

This directory contains all tests for the backend application, organized by type and purpose.

## Directory Structure

```
tests/
├── integration/     # Integration tests (testing multiple components together)
├── unit/           # Unit tests (testing individual functions/modules)
├── mocks/          # Mock implementations for testing
├── utils/          # Test utilities and helpers
├── setup.ts        # Global test setup and teardown
└── README.md       # This file
```

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with UI
npm run test:ui

# Run tests with coverage
npm run test:coverage
```

## Configuration

### Environment Variables

Make sure to set up a test database URL in your environment:

```bash
# .env or .env.test
DATABASE_URL="postgresql://user:password@localhost:5432/cartova_test"
```

**Important:** Use a separate database for testing to avoid affecting development data.

### Vitest Configuration

Tests are configured in `vitest.config.ts` with the following features:

- **Sequential Execution**: Tests run in band (one at a time) to prevent database conflicts
- **ES Modules Support**: Full ESM support with TypeScript
- **Path Aliases**: Use `@/` for src imports and `@tests/` for test imports
- **Database Reset**: Database is cleaned before each test via `beforeEach` hooks

## Writing Tests

### Unit Tests

Unit tests should test individual functions or modules in isolation:

```typescript
import { describe, it, expect } from "vitest";

describe("MyFunction", () => {
  it("should do something", () => {
    expect(myFunction()).toBe(expected);
  });
});
```

### Integration Tests

Integration tests can access the database and test multiple components:

```typescript
import { describe, it, expect } from "vitest";
import { getPrismaClient } from "../utils/database.js";

describe("User API", () => {
  const prisma = getPrismaClient();

  it("should create a user", async () => {
    const user = await prisma.user.create({
      data: { name: "Test User" },
    });
    expect(user).toBeDefined();
  });
});
```

## Database Testing

### Automatic Cleanup

The database is automatically cleaned before each test via the `beforeEach` hook in `setup.ts`. This ensures test isolation.

### Database Utilities

- `getPrismaClient()`: Get the Prisma client instance
- `cleanDatabase()`: Remove all data from tables (used automatically)
- `resetDatabase()`: Full database reset with migrations
- `connectDatabase()`: Connect to the database
- `disconnectDatabase()`: Disconnect from the database

### Manual Database Operations

```typescript
import { cleanDatabase, resetDatabase } from "../utils/database.js";

// In a test
it("should handle data", async () => {
  // Database is already clean from beforeEach
  // ... your test code
});
```

## Mocking

Mock implementations are available in the `mocks/` directory:

```typescript
import { createMockPrismaClient } from "../mocks/prisma.mock.js";

// In your test
const mockPrisma = createMockPrismaClient();
```

## Best Practices

1. **Test Isolation**: Each test should be independent and not rely on other tests
2. **Clean State**: Database is cleaned automatically, don't assume any existing data
3. **Descriptive Names**: Use clear, descriptive test names
4. **Arrange-Act-Assert**: Structure tests with setup, execution, and assertions
5. **Async/Await**: Always await database operations and HTTP requests
6. **Error Testing**: Test both success and error cases

## Troubleshooting

### Tests Failing Due to Database

- Ensure `DATABASE_URL` points to a test database
- Check that migrations are up to date: `npx prisma migrate dev`
- Verify database connection: `npx prisma db pull`

### Import Errors

- Make sure to use `.js` extensions in imports (TypeScript + ESM requirement)
- Check that path aliases are configured in `vitest.config.ts`

### Tests Timing Out

- Increase timeout in `vitest.config.ts` if needed
- Check for hanging database connections
- Ensure `afterAll` hooks properly clean up resources
