# Hono Framework

> A lightning-fast, lightweight web framework for the edge and beyond.

## Overview

[Hono](https://hono.dev) (炎, meaning "flame" in Japanese) is our core web framework, chosen for its exceptional performance, TypeScript-first design, and runtime-agnostic architecture.

## Why Hono?

### Philosophy Alignment

Hono's design principles perfectly align with Cartova's goals:

| Hono Principle | Cartova Benefit |
|----------------|-----------------|
| **Speed** | Sub-millisecond routing, critical for e-commerce transactions |
| **Lightweight** | Minimal bundle size (~14KB), fast cold starts |
| **Type Safety** | End-to-end TypeScript inference from routes to responses |
| **Web Standards** | Uses native `Request`/`Response`, future-proof design |
| **Multi-Runtime** | Deploy anywhere: Node.js, Deno, Bun, Cloudflare Workers |

### Performance Benchmarks

Hono consistently outperforms alternatives:

- **8-25x faster** than Express for routing and middleware
- **Minimal overhead** compared to raw HTTP handlers
- **Efficient memory usage** with optimized request handling

## Implementation in Cartova

### Application Setup

```typescript
// src/app.ts
import { Hono } from 'hono';
import { cors } from 'hono/cors';

const app = new Hono();

// Middleware chain
app.use('*', cors({
  origin: (origin) => {
    if (origin.endsWith('.cartova.dev') || origin === 'https://cartova.dev') {
      return origin;
    }
    return null;
  },
  credentials: true,
}));

app.use('*', logger);
app.onError(errorHandler);
app.notFound(notFoundHandler);

// Routes
app.route('/api/dashboard/stores', storesRoutes);
```

### Route Definition Pattern

We leverage Hono's type-safe routing with chained handlers:

```typescript
// src/routes/dashboard/stores/router.ts
import { Hono } from 'hono';

const router = new Hono();

// Middleware composition for route groups
router.use(requiresSignedInUser, requiresActiveOrganization);

// Route handlers with full type inference
router.get('/', ...getOrganizationStoresRoute, async (c) => {
  const stores = await getAllStores(c.organizationId!, c.req.valid('query'));
  return c.json(stores);
});

router.post('/', ...createStoreRoute, async (c) => {
  const store = await createStore(c.req.valid('json'), c.organizationId!);
  return c.json(store, 201);
});
```

### Context Extension for Type Safety

We extend Hono's context with custom properties:

```typescript
// src/middlewares/auth.ts
import type { Session, User } from 'better-auth';
import type { Member, Organization } from 'better-auth/plugins';

declare module 'hono' {
  interface Context {
    user: User | null;
    session: Session | null;
    organizationId: string | null;
    organization: Organization | null;
    membership: Member | null;
  }
}

export const sessionMiddleware = createMiddleware(async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  
  c.user = session?.user || null;
  c.session = session?.session || null;
  c.organizationId = session?.session?.activeOrganizationId || null;
  
  return next();
});
```

### Request Validation Integration

Hono integrates seamlessly with Zod for validation:

```typescript
import { standardValidator } from '@hono/standard-validator';

// Route configuration with validation
export const createStoreRoute = [
  standardValidator('json', StoreCreateSchema),
  describeRoute({
    description: 'Create a new store',
    tags: ['Stores'],
  }),
];

// In the handler, validated data is type-safe
router.post('/', ...createStoreRoute, async (c) => {
  const data = c.req.valid('json'); // Type: StoreCreate
  // TypeScript knows the exact shape of 'data'
});
```

## Key Features Used

### 1. CORS Configuration

Dynamic origin validation for multi-domain support:

```typescript
cors({
  origin: (origin) => {
    // Allow localhost for development
    if (origin === 'http://localhost:5173') return origin;
    // Allow any cartova.dev subdomain
    if (origin.endsWith('.cartova.dev')) return origin;
    return null; // Reject unauthorized origins
  },
  allowHeaders: ['Authorization', 'Content-Type'],
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: true,
}),
```

### 2. OpenAPI Documentation

Built-in OpenAPI spec generation via `hono-openapi`:

```typescript
import { openAPIRouteHandler } from 'hono-openapi';
import { Scalar } from '@scalar/hono-api-reference';

// Generate OpenAPI JSON
app.get('/docs/json', openAPIRouteHandler(app, {
  documentation: {
    openapi: '3.0.3',
    info: {
      title: 'Cartova API',
      version: '1.0.0',
    },
  },
}));

// Beautiful documentation UI
app.get('/docs', Scalar({
  sources: [{ url: '/docs/json', title: 'Cartova API' }],
  theme: 'default',
}));
```

### 3. Nested Routing

Clean route composition with sub-routers:

```typescript
// Main router
app.route('/api/dashboard/stores', storesRoutes);

// Stores router nests sub-resources
router.route('/:storeId/categories', categoriesRoutes);
router.route('/:storeId/products', productsRoutes);

// Results in: /api/dashboard/stores/:storeId/products
```

### 4. Error Handling

Centralized error handling with custom middleware:

```typescript
app.onError(errorHandler);
app.notFound(notFoundHandler);

// In errorHandler, convert exceptions to JSON responses
const errorHandler = (err: Error, c: Context) => {
  if (err instanceof HttpException) {
    return c.json({ 
      message: err.message,
      statusCode: err.statusCode 
    }, err.statusCode);
  }
  // Log unexpected errors
  console.error(err);
  return c.json({ message: 'Internal Server Error' }, 500);
};
```

## Best Practices

### Route Handler Guidelines

1. **Keep handlers thin** — Delegate to services
2. **Validate early** — Use middleware for input validation
3. **Type your responses** — Return consistent shapes
4. **Chain middleware** — Compose reusable middleware

```typescript
// ✅ Good: Thin handler, service delegation
router.get('/:storeId', ...getStoreByIdRoute, async (c) => {
  const { storeId } = c.req.valid('param');
  const store = await getStoreById(c.organizationId!, storeId);
  if (!store) throw new HttpNotFound('Store not found');
  return c.json(store);
});

// ❌ Avoid: Business logic in handler
router.get('/:storeId', async (c) => {
  const storeId = c.req.param('storeId');
  // Don't put complex logic here
  const result = await db.query.stores.findFirst({...});
  // ...
});
```

### Middleware Composition

Stack middleware for clean, reusable authorization:

```typescript
// Public routes
app.get('/health', (c) => c.json({ status: 'healthy' }));

// Authenticated routes
router.use(requiresSignedInUser);

// Organization-scoped routes  
router.use(requiresActiveOrganization);

// Admin-only routes
router.delete('/:id', requiresRoles(['owner', 'admin']), ...handler);
```

## Resources

- [Hono Documentation](https://hono.dev)
- [Hono Examples](https://github.com/honojs/hono/tree/main/docs)
- [OpenAPI Integration](https://hono.dev/docs/guides/plugins/openapi)

---

*Next: [Drizzle ORM](./drizzle.md) — Type-safe database operations*
