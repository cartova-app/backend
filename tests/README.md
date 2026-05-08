# Tests

This directory contains all tests for the backend, organized by type.

## Directory Structure

```
tests/
├── integration/
│   └── api/
│       └── dashboard/
│           ├── categories.test.ts
│           ├── chatbot.test.ts
│           ├── products.test.ts
│           └── stores.test.ts
├── unit/               # Unit tests (testing individual functions/modules)
├── utils/
│   ├── auth.ts         # Helpers for creating authenticated test sessions
│   ├── database.ts     # DB connection, cleanup, and lifecycle helpers
│   └── service-runner.ts  # Spawn child processes in tests
├── setup.ts            # Global beforeAll / afterAll hooks
└── README.md           # This file
```

## Environment Setup

Tests run against a **dedicated test database** to avoid touching development data. Create a `.env.test` file at the project root:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/cartova_test

# Include any other variables required by src/env.ts
RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
SENDER_EMAIL_ADDRESS=noreply@cartova.dev
CLIENT_URL=http://localhost:5173
EXCHANGE_RATE_API_KEY=xxxxxxxxxxxxxxxxxxxxxxxx
RUSTFS_ACCESS_KEY_ID=your_access_key
RUSTFS_SECRET_ACCESS_KEY=your_secret_key
RUSTFS_ENDPOINT_URL=http://localhost:9000
```

> **Important:** `DATABASE_URL` must point to a separate database (e.g. `cartova_test`). All tables are truncated before every test file.

## Running Tests

```bash
# Run all tests (pretest hook applies the schema and creates buckets automatically)
pnpm test

# Watch mode — re-runs affected tests on file changes
pnpm vitest --watch

# Interactive browser UI
pnpm test:ui

# With coverage report
pnpm test:coverage
```

The `pretest` script runs automatically before `pnpm test`. It:

1. Pushes the current Drizzle schema to the test database (`drizzle-kit push` using `drizzle.test.config.ts`)
2. Creates the required RustFS storage buckets against the test storage endpoint

You do **not** need to run these steps manually.

## Vitest Configuration

See `vitest.config.ts` at the project root. Key settings:

| Setting | Value | Reason |
|---|---|---|
| `pool` | `forks` | Isolates each file in a separate process |
| `fileParallelism` | `false` | Prevents concurrent DB mutations across test files |
| `testTimeout` | `10 000 ms` | Default per-test timeout |
| `hookTimeout` | `30 000 ms` | Allows slower DB/setup hooks |
| `setupFiles` | `tests/setup.ts` | Global lifecycle hooks |

### Path Aliases

| Alias | Resolves to |
|---|---|
| `@/` | `src/` |
| `@tests/` | `tests/` |

Always use `.js` extensions in imports (TypeScript + ESM requirement):

```typescript
import { getDatabase } from '@tests/utils/database.js';
```

## Test Utilities (`tests/utils/`)

### `database.ts`

| Export | Description |
|---|---|
| `getDatabase()` | Returns the Drizzle instance (lazy-initialized from `DATABASE_URL`) |
| `connectDatabase()` | Explicitly initializes the connection pool |
| `disconnectDatabase()` | Closes the connection pool |
| `cleanDatabase()` | Truncates all public tables (called automatically in `beforeEach`) |

### `auth.ts`

Helpers for creating authenticated HTTP requests or seeding auth state needed by protected route tests.

### `service-runner.ts`

`ServiceRunner` — spawns an npm script as a child process. Useful for integration tests that need a running service.

## Writing Tests

### Unit Tests

Test individual functions in isolation. Place files in `tests/unit/`.

```typescript
import { describe, it, expect } from 'vitest';
import { myFunction } from '@/utils/my-function.js';

describe('myFunction', () => {
  it('returns expected value', () => {
    expect(myFunction('input')).toBe('expected');
  });
});
```

### Integration Tests

Test routes end-to-end against the real database. Place files under `tests/integration/`.

```typescript
import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import app from '@/app.js';
import { cleanDatabase, disconnectDatabase } from '@tests/utils/database.js';

describe('GET /api/stores', () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it('returns an empty list when no stores exist', async () => {
    const res = await app.request('/api/stores');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual([]);
  });
});
```

## Best Practices

1. **One concern per test** — each `it` block should assert exactly one behavior.
2. **Clean state** — the database is wiped before each test file; never assume pre-existing rows.
3. **Descriptive names** — write names that read as sentences: `"returns 404 when store does not exist"`.
4. **Arrange – Act – Assert** — keep setup, execution, and assertions clearly separated.
5. **Always `await`** — every database call and HTTP request must be awaited.
6. **Test both paths** — cover success responses *and* error/edge cases.
7. **Close connections** — call `disconnectDatabase()` in `afterAll` to prevent hanging processes.

## Troubleshooting

### Schema out of date

If tests fail with missing columns or tables, re-push the schema to the test database:

```bash
dotenv -e .env.test -- pnpm drizzle-kit push --config drizzle.test.config.ts
```

### Import resolution errors

- Ensure all imports use `.js` extensions.
- Check that path aliases (`@/`, `@tests/`) are correctly defined in `vitest.config.ts`.

### Tests timing out

- Increase `testTimeout` or `hookTimeout` in `vitest.config.ts`.
- Check for un-awaited promises or hanging database connections.
- Confirm `disconnectDatabase()` is called in `afterAll`.
