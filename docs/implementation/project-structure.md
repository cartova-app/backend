# Project Structure

> How the Cartova Backend codebase is organized.

## Overview

The codebase follows a layered architecture with clear separation of concerns:

```
backend/
├── .agent/                 # AI assistant configuration
│   ├── skills/            # Skill definitions
│   └── workflows/         # Automated workflows
├── .github/               # GitHub Actions and templates
│   └── workflows/         # CI/CD pipelines
├── biome-plugins/         # Custom Biome lint rules
├── docs/                  # Documentation (you are here)
├── drizzle/               # Generated database migrations
├── images/                # Static image assets
├── node_modules/          # Dependencies
├── src/                   # Application source code
│   ├── emails/           # Email templates (React Email)
│   ├── lib/              # Core library setup
│   ├── middlewares/      # Hono middleware
│   ├── models/           # Drizzle schema definitions
│   ├── routes/           # API route handlers
│   ├── schemas/          # Zod validation schemas
│   ├── services/         # Business logic layer
│   ├── utils/            # Shared utilities
│   ├── app.ts            # Hono app configuration
│   ├── env.ts            # Environment validation
│   ├── index.ts          # Server entry point
│   └── seed.ts           # Database seeding script
├── tests/                 # Test suite
│   ├── integration/      # API integration tests
│   ├── utils/            # Test utilities
│   └── setup.ts          # Test configuration
├── biome.json            # Linter/formatter config
├── drizzle.config.ts     # Drizzle Kit config
├── package.json          # Dependencies and scripts
├── tsconfig.json         # TypeScript config
└── vitest.config.ts      # Test framework config
```

## Source Directory (`src/`)

### Entry Points

| File | Purpose |
|------|---------|
| `index.ts` | Server bootstrap, starts HTTP listener |
| `app.ts` | Hono app configuration, middleware registration |
| `env.ts` | Environment variable validation with Zod |
| `seed.ts` | Database seeding for development |

#### `index.ts` — Server Entry

```typescript
// src/index.ts
import { serve } from '@hono/node-server';
import app from './app.js';
import env from './env.js';

console.log(`Server starting on port ${env.PORT}`);
serve({ fetch: app.fetch, port: env.PORT });
```

#### `app.ts` — Application Configuration

```typescript
// src/app.ts
import { Hono } from 'hono';
import { cors } from 'hono/cors';

const app = new Hono();

// 1. Global middleware
app.use('*', cors({ ... }));
app.use('*', logger);

// 2. Error handling
app.onError(errorHandler);
app.notFound(notFoundHandler);

// 3. Documentation
app.get('/docs/json', openAPIRouteHandler(app, { ... }));
app.get('/docs', Scalar({ ... }));

// 4. Utility routes
app.get('/', (c) => c.json({ message: 'Cartova API' }));
app.get('/health', (c) => c.json({ status: 'healthy' }));

// 5. Authentication
app.on(['POST', 'GET'], '/api/auth/*', (c) => auth.handler(c.req.raw));
app.use('*', sessionMiddleware);

// 6. API routes
app.route('/api/dashboard/stores', storesRoutes);
app.route('/api/dashboard/chatbot', chatbotRoutes);

export default app;
```

### Core Library (`lib/`)

Initialization of core services:

| File | Purpose |
|------|---------|
| `auth.ts` | Better Auth configuration |
| `db.ts` | Drizzle ORM instance |
| `resend.ts` | Resend email client |
| `file-type.ts` | File type detection utilities |

```typescript
// src/lib/db.ts
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from '../models/index.js';
import env from '../env.js';

export const db = drizzle(env.DATABASE_URL, { schema });
```

### Models (`models/`)

Drizzle schema definitions:

| File | Contents |
|------|----------|
| `auth.ts` | Users, sessions, organizations, members (Better Auth) |
| `stores.ts` | Store entity and relations |
| `products.ts` | Product entity and relations |
| `categories.ts` | Category entity and relations |
| `product-categories.ts` | Junction table for many-to-many |
| `index.ts` | Re-exports all models |

```typescript
// src/models/index.ts
export * from './auth.js';
export * from './categories.js';
export * from './product-categories.js';
export * from './products.js';
export * from './stores.js';
```

### Schemas (`schemas/`)

Zod validation schemas:

| File | Contents |
|------|----------|
| `stores.ts` | Store CRUD schemas |
| `products.ts` | Product CRUD schemas |
| `categories.ts` | Category CRUD schemas |
| `pagination.ts` | Reusable pagination schema |
| `currencies.ts` | Currency validation |
| `upload.ts` | File upload schemas |

### Routes (`routes/`)

API endpoint handlers:

```
routes/
└── dashboard/
    ├── stores/
    │   ├── router.ts    # Store endpoints
    │   └── config.ts    # Route configuration
    ├── products/
    │   ├── router.ts    # Product endpoints
    │   └── config.ts    # Route configuration
    ├── categories/
    │   ├── router.ts    # Category endpoints
    │   └── config.ts    # Route configuration
    └── chatbot/
        ├── router.ts    # AI chatbot endpoint
        └── config.ts    # Route configuration
```

**Pattern: Router + Config Separation**

```typescript
// router.ts — Request handling
router.post('/', ...createStoreRoute, async (c) => {
  const store = await createStore(c.req.valid('json'), c.organizationId!);
  return c.json(store, 201);
});

// config.ts — Validation & documentation
export const createStoreRoute = [
  standardValidator('json', StoreCreateSchema),
  describeRoute({
    description: 'Create a new store',
    tags: ['Stores'],
  }),
];
```

### Services (`services/`)

Business logic layer:

| File | Responsibility |
|------|----------------|
| `stores.ts` | Store CRUD operations |
| `products.ts` | Product CRUD operations |
| `categories.ts` | Category CRUD operations |
| `currencies.ts` | Currency conversion |
| `emails.ts` | Email sending functions |
| `storage.ts` | File storage operations |

```typescript
// services/stores.ts
export const getAllStores = async (orgId: string, query: StoreQuery) => { ... };
export const getStoreById = async (orgId: string, storeId: string) => { ... };
export const createStore = async (data: StoreCreate, orgId: string) => { ... };
export const updateStore = async (orgId: string, id: string, data: StoreUpdate) => { ... };
export const deleteStore = async (orgId: string, storeId: string) => { ... };
```

### Middlewares (`middlewares/`)

Request processing middleware:

| File | Purpose |
|------|---------|
| `auth.ts` | Session extraction, authorization guards |
| `error-handler.ts` | Global error handling |
| `logger.ts` | Request logging |
| `validate.ts` | Custom validation utilities |

### Utils (`utils/`)

Shared utility functions:

| File | Purpose |
|------|---------|
| `where-builder.ts` | Fluent query builder |
| `collections.ts` | Array/object helpers |
| `errors.ts` | Error utilities |
| `files.ts` | File handling utilities |

### Emails (`emails/`)

React Email templates:

| File | Purpose |
|------|---------|
| `forgotPassword.tsx` | Password reset email |
| `organizationInvitation.tsx` | Team invitation email |

## Tests Directory (`tests/`)

```
tests/
├── integration/          # API tests
│   ├── stores.test.ts
│   ├── products.test.ts
│   ├── categories.test.ts
│   └── auth.test.ts
├── utils/               # Test helpers
│   ├── database.ts      # DB utilities
│   ├── auth.ts          # Auth helpers
│   └── factories.ts     # Test data factories
├── setup.ts             # Global setup
└── README.md            # Test documentation
```

## Configuration Files

### TypeScript Configuration

```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "esModuleInterop": true,
    "strict": true,
    "outDir": "./dist",
    "rootDir": "./src"
  }
}
```

### Drizzle Configuration

```typescript
// drizzle.config.ts
export default defineConfig({
  out: './drizzle',
  schema: './src/models/index.ts',
  dialect: 'postgresql',
  dbCredentials: {
    url: env.DATABASE_URL,
  },
});
```

### Biome Configuration

```json
// biome.json
{
  "formatter": { "indentStyle": "space", "lineWidth": 120 },
  "linter": { "rules": { "recommended": true } },
  "javascript": { "formatter": { "quoteStyle": "single" } }
}
```

## Import Conventions

### Path Aliases

We use relative imports with `.js` extensions (required for ESM):

```typescript
// ✅ Correct
import { db } from '../lib/db.js';
import { products } from '../models/index.js';

// ❌ Incorrect (missing .js)
import { db } from '../lib/db';
```

### Import Order

Biome automatically organizes imports:

```typescript
// 1. External dependencies
import { Hono } from 'hono';
import { eq } from 'drizzle-orm';

// 2. Absolute imports (from lib/)
import { db } from '../lib/db.js';

// 3. Relative imports
import { createStore } from './services.js';
```

## Naming Conventions

| Context | Convention | Example |
|---------|------------|---------|
| Files | kebab-case | `error-handler.ts` |
| Directories | lowercase | `middlewares/` |
| Variables/Functions | camelCase | `getAllProducts` |
| Types/Interfaces | PascalCase | `ProductCreate` |
| Constants | UPPER_SNAKE | `MAX_FILE_SIZE` |
| Schemas | PascalCase + Schema | `ProductCreateSchema` |
| Database Tables | snake_case (plural) | `products`, `product_categories` |

---

*Next: [API Design](./api-design.md) — RESTful conventions and patterns*
