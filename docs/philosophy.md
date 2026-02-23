# Philosophy & Design Principles

> The guiding principles and motivations behind the Cartova Backend architecture.

## Core Philosophy

The Cartova backend is built on three foundational pillars that inform every architectural decision:

### 1. 🔒 Type Safety First

> *"If it compiles, it works."*

TypeScript isn't just a language choice—it's a commitment to correctness. Every layer of the stack is designed to provide compile-time guarantees:

- **Drizzle ORM** infers types directly from schema definitions
- **Zod** bridges runtime validation with static type inference
- **Hono** provides end-to-end type safety from routes to responses
- **Better Auth** extends session and user types transparently

**Why this matters:**

Traditional JavaScript applications often discover type errors at runtime—in production. By choosing TypeScript-first tools, we shift error discovery to development time, dramatically reducing bugs that reach users.

```typescript
// Types flow from the database schema to the API response
const product = await db.query.products.findFirst({
  where: eq(products.id, productId),
});
// TypeScript knows exactly what 'product' contains
```

### 2. ⚡ Performance by Default

> *"Every millisecond counts."*

We selected tools optimized for speed without sacrificing developer experience:

| Tool | Performance Benefit |
|------|---------------------|
| **Hono** | 8-25x faster than Express, minimal overhead |
| **Drizzle** | Zero dependencies, thin SQL abstraction |
| **Biome** | Rust-powered, 15x faster than ESLint |
| **Vitest** | Native ESM, instant feedback loop |

**Why this matters:**

In an API that handles e-commerce transactions, latency directly impacts user experience and conversion rates. Our stack ensures fast cold starts (critical for serverless) and minimal runtime overhead.

### 3. 🎯 Developer Experience

> *"Make the right thing the easy thing."*

Great DX leads to better code. We chose tools with:

- **Minimal configuration** — Sensible defaults that just work
- **Excellent IDE support** — Autocomplete, hover hints, and refactoring
- **Clear error messages** — Actionable feedback when things go wrong
- **Modern patterns** — Aligned with current JavaScript ecosystem trends

## Architectural Decisions

### SQL-First, Not Abstraction-First

We chose **Drizzle ORM** over Prisma because we value staying close to SQL:

```typescript
// Drizzle: Explicit, SQL-like syntax
const products = await db
  .select()
  .from(productsTable)
  .where(eq(products.storeId, storeId));

// vs. Prisma's more abstracted approach
```

**Benefits:**
- Developers understand exactly what queries execute
- No hidden N+1 problems or unexpected query behavior
- Easier to optimize complex queries
- Type inference without code generation

### Validation at Boundaries

Every API endpoint validates input data at the boundary using **Zod**:

```typescript
export const ProductCreateSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  price: z.number().min(0),
  quantity: z.number().min(0),
  categories: z.array(z.string()).optional(),
});
```

**Why boundaries matter:**

Once data passes validation, internal functions trust it completely. This creates a clear contract: external data is untrusted, internal data is valid.

### Layered Architecture

The codebase follows a clean separation of concerns:

```
src/
├── routes/        # HTTP layer (request/response handling)
├── services/      # Business logic layer
├── models/        # Database schema definitions
├── schemas/       # Validation schemas
├── middlewares/   # Cross-cutting concerns
└── utils/         # Shared utilities
```

**Each layer has a single responsibility:**

| Layer | Responsibility |
|-------|----------------|
| **Routes** | Parse requests, validate input, call services, format responses |
| **Services** | Business logic, orchestration, data transformation |
| **Models** | Database schema, relations, type definitions |
| **Schemas** | Input/output validation, type inference |
| **Middlewares** | Authentication, logging, error handling |

### Organization-Based Multi-Tenancy

Cartova uses organization-based tenancy powered by **Better Auth**:

```typescript
// Every resource is scoped to an organization
const store = await getStoreById(c.organizationId!, storeId);
```

**Benefits:**
- Clear data isolation between tenants
- Built-in team collaboration (members, admins, owners)
- Seamless invitation and onboarding flows
- Row-level security through application logic

## Design Patterns

### Middleware Composition

Authentication and authorization are composed through middleware stacks:

```typescript
// Layer 1: Session middleware (runs on all routes)
app.use('*', sessionMiddleware);

// Layer 2: Route-specific requirements
router.use(requiresSignedInUser, requiresActiveOrganization);

// Layer 3: Resource-specific access control
router.put('/:storeId', ...updateStoreRoute, requiresRoles(['owner', 'admin']));
```

### Service Layer Pattern

Business logic lives in services, not routes:

```typescript
// routes/stores/router.ts
router.post('/', ...createStoreRoute, async (c) => {
  const store = await createStore(c.req.valid('json'), c.organizationId!);
  return c.json(store, 201);
});

// services/stores.ts
export const createStore = async (data: StoreCreate, organizationId: string) => {
  // Business logic, validation, database operations
};
```

**Why separate?**
- Routes can change (REST → GraphQL) without touching business logic
- Services are easily unit-testable
- Clear dependency flow

### Schema-Driven Development

Schemas are the source of truth for both validation and types:

```typescript
// Define once, use everywhere
export const ProductSchema = createSelectSchema(products);
export type Product = z.infer<typeof ProductSchema>;

// Validation
const validated = ProductCreateSchema.parse(input);

// API documentation (OpenAPI)
router.post('/', validator('json', ProductCreateSchema), handler);
```

## Trade-offs We Accept

Every architecture involves trade-offs. Here are ours:

### Drizzle vs. Prisma

| Prisma Advantage | Why We Accept the Trade-off |
|------------------|------------------------------|
| More abstraction | We prefer SQL visibility |
| Schema-first workflow | Code-first fits our flow better |
| Built-in migrations GUI | CLI tools are sufficient |

### Better Auth vs. Auth.js

| Auth.js Advantage | Why We Accept the Trade-off |
|-------------------|------------------------------|
| More mature | Better Auth's organization support is unmatched |
| Larger community | Growing community + excellent docs |

### Hono vs. Express

| Express Advantage | Why We Accept the Trade-off |
|-------------------|------------------------------|
| Massive ecosystem | Hono's speed + type safety outweigh |
| More tutorials | Modern docs are excellent |

## Future Considerations

As Cartova grows, we're prepared for:

- **Horizontal scaling** — Stateless design enables multi-instance deployment
- **Event sourcing** — Service layer can evolve to event-driven
- **GraphQL layer** — Routes can coexist with or transition to GraphQL
- **Edge deployment** — Hono's runtime-agnostic design enables Cloudflare Workers

---

*Continue to [Architecture Overview](./architecture.md) for system design details.*
