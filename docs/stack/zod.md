# Zod

> TypeScript-first schema validation with static type inference.

## Overview

[Zod](https://zod.dev) is our schema validation library, providing runtime validation with compile-time type safety. It bridges the gap between TypeScript's static types and runtime data validation.

## Why Zod?

### Philosophy: Parse, Don't Just Validate

Zod follows a "parse, don't validate" approach:

```typescript
// Parsing: Transform unknown data into a known type
const result = ProductSchema.parse(untrustedInput);
// result is now guaranteed to be a Product

// vs. Validation: Just check if something is valid
if (isValid(input)) {
  // Still need to assert or cast types
}
```

### Key Principles

| Principle | Description |
|-----------|-------------|
| **TypeScript-First** | Built for TypeScript, types inferred automatically |
| **Runtime Validation** | Catches errors that TypeScript can't (API inputs) |
| **Zero Dependencies** | Lightweight, works everywhere |
| **Composable** | Build complex schemas from simple ones |
| **Transformations** | Parse and transform in one step |

### TypeScript Alone Isn't Enough

```typescript
// TypeScript trusts your types at compile time
interface Product {
  name: string;
  price: number;
}

// But at runtime, this could be anything:
const input = await request.json(); // Type: unknown

// You need Zod to ensure it matches:
const product = ProductSchema.parse(input);
// Now TypeScript AND runtime agree
```

## Implementation in Cartova

### Schema Definitions

Schemas define the shape and constraints of data:

```typescript
// src/schemas/products.ts
import { createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';
import { products } from '../models/products.js';
import { paginationQuerySchema } from './pagination.js';
import { StoreIdParamsSchema } from './stores.js';

// Generate schema from Drizzle table
export const ProductSchema = createSelectSchema(products, {
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

// Create schema for POST requests
export const ProductCreateSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  price: z.number().min(0),
  quantity: z.number().min(0),
  categories: z.array(z.string()).optional(),
});

// Update schema (all fields optional)
export const ProductUpdateSchema = ProductCreateSchema.partial();

// URL parameter schemas
export const ProductIdParamsSchema = StoreIdParamsSchema.extend({ 
  productId: z.uuid() 
});

// Query schemas with transformations
export const ProductQuerySchema = z
  .object({
    q: z.string().optional(),
    categories: z
      .string()
      .transform((val) => val.split(','))  // "a,b,c" → ["a", "b", "c"]
      .pipe(z.array(z.uuid()))
      .optional(),
    sort: z.enum(['asc', 'desc']).optional(),
    sortBy: z.enum(['name', 'price', 'createdAt', 'updatedAt']).optional(),
  })
  .extend(paginationQuerySchema.shape);

// Type inference
export type Product = z.infer<typeof ProductSchema>;
export type ProductCreate = z.infer<typeof ProductCreateSchema>;
export type ProductQuery = z.infer<typeof ProductQuerySchema>;
export type ProductUpdate = z.infer<typeof ProductUpdateSchema>;
```

### Environment Validation

Validate environment variables at startup:

```typescript
// src/env.ts
import z from 'zod';

export default z
  .object({
    PORT: z.coerce.number().default(3000),
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    DATABASE_URL: z.url(),
    RESEND_API_KEY: z.string().startsWith('re_').length(36),
    SENDER_EMAIL_ADDRESS: z.email().endsWith('@cartova.dev'),
    CLIENT_URL: z.url(),
    EXCHANGE_RATE_API_KEY: z.string(),
    OLLAMA_API_KEY: z.string().optional(),
  })
  .parse(process.env);

// If any env var is missing or invalid, the app crashes immediately
// with a clear error message
```

### Route Validation

Integrate with Hono's validation middleware:

```typescript
// src/routes/dashboard/stores/config.ts
import { describeRoute } from 'hono-openapi';
import { standardValidator } from '@hono/standard-validator';
import { StoreCreateSchema, StoreIdParamsSchema } from '../../../schemas/stores.js';

export const createStoreRoute = [
  standardValidator('json', StoreCreateSchema),
  describeRoute({
    description: 'Create a new store',
    tags: ['Stores'],
  }),
];

export const getStoreByIdRoute = [
  standardValidator('param', StoreIdParamsSchema),
  describeRoute({
    description: 'Get a store by ID',
    tags: ['Stores'],
  }),
];

// In the router:
router.post('/', ...createStoreRoute, async (c) => {
  const data = c.req.valid('json');  // Fully typed!
  const store = await createStore(data, c.organizationId!);
  return c.json(store, 201);
});
```

### Pagination Schema

Reusable pagination schema pattern:

```typescript
// src/schemas/pagination.ts
import { z } from 'zod';

export const paginationQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

// Extended by other schemas:
export const ProductQuerySchema = z
  .object({
    q: z.string().optional(),
    // ...product-specific fields
  })
  .extend(paginationQuerySchema.shape);
```

### Store Schemas

Complete schema pattern example:

```typescript
// src/schemas/stores.ts
import { z } from 'zod';

export const StoreIdParamsSchema = z.object({
  storeId: z.uuid(),
});

export const StoreCreateSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  domain: z.string().optional(),
  theme: z.enum(['basic', 'modern', 'elegant']).default('basic'),
  type: z.enum(['ecommerce', 'showcase']).default('ecommerce'),
  defaultCurrency: z.string().default('EGP'),
  allowedCurrencies: z.array(z.string()).default(['EGP']),
});

export const StoreUpdateSchema = StoreCreateSchema.partial();

export const StoreQuerySchema = z
  .object({
    q: z.string().optional(),
  })
  .extend(paginationQuerySchema.shape);

export type StoreCreate = z.infer<typeof StoreCreateSchema>;
export type StoreUpdate = z.infer<typeof StoreUpdateSchema>;
export type StoreQuery = z.infer<typeof StoreQuerySchema>;
```

## Common Patterns

### Schema Composition

Build complex schemas from simple ones:

```typescript
// Base schemas
const AddressSchema = z.object({
  street: z.string(),
  city: z.string(),
  country: z.string(),
});

const ContactSchema = z.object({
  email: z.email(),
  phone: z.string().optional(),
});

// Composed schema
const CustomerSchema = z.object({
  name: z.string(),
  address: AddressSchema,
  contact: ContactSchema,
});
```

### Optional vs Required

```typescript
// All required
const Required = z.object({
  name: z.string(),
  email: z.email(),
});

// All optional (for updates)
const AllOptional = Required.partial();

// Some optional
const SomeOptional = Required.partial({ email: true });

// Nullable vs optional
z.string().optional();  // string | undefined
z.string().nullable();  // string | null
z.string().nullish();   // string | null | undefined
```

### Transformations

```typescript
// Parse CSV to array
const CsvToArray = z.string().transform(v => v.split(','));

// Coerce types
z.coerce.number();    // "123" → 123
z.coerce.boolean();   // "true" → true
z.coerce.date();      // "2024-01-01" → Date

// Custom transforms
const SlugSchema = z.string().transform(v => 
  v.toLowerCase().replace(/\s+/g, '-')
);
```

### Refinements

Add custom validation logic:

```typescript
const PasswordSchema = z
  .string()
  .min(8)
  .refine(
    (password) => /[A-Z]/.test(password),
    { message: 'Password must contain an uppercase letter' }
  )
  .refine(
    (password) => /[0-9]/.test(password),
    { message: 'Password must contain a number' }
  );

const DateRangeSchema = z.object({
  startDate: z.date(),
  endDate: z.date(),
}).refine(
  (data) => data.endDate > data.startDate,
  { message: 'End date must be after start date' }
);
```

### Error Handling

```typescript
// Safe parsing (doesn't throw)
const result = ProductSchema.safeParse(input);

if (result.success) {
  const product = result.data;  // Typed correctly
} else {
  const errors = result.error.errors;
  // [{ path: ['price'], message: 'Expected number' }]
}

// Throwing parse
try {
  const product = ProductSchema.parse(input);
} catch (error) {
  if (error instanceof z.ZodError) {
    console.log(error.issues);
  }
}
```

## Integration with Drizzle

### drizzle-zod

Generate Zod schemas from Drizzle tables:

```typescript
import { createSelectSchema, createInsertSchema } from 'drizzle-zod';
import { products } from '../models/products.js';

// Schema for SELECT results
const ProductSelectSchema = createSelectSchema(products);

// Schema for INSERT operations (auto-generated fields excluded)
const ProductInsertSchema = createInsertSchema(products);

// Override specific fields
const ProductSchema = createSelectSchema(products, {
  createdAt: z.iso.datetime(),  // Custom date format
  updatedAt: z.iso.datetime(),
});
```

## Best Practices

### 1. Validate at Boundaries

```typescript
// ✅ Validate API input
router.post('/', standardValidator('json', CreateSchema), async (c) => {
  const data = c.req.valid('json'); // Trusted
});

// ✅ Validate environment variables
const env = EnvSchema.parse(process.env);

// ✅ Validate external API responses
const externalData = ExternalSchema.parse(await fetchExternalApi());
```

### 2. Infer Types, Don't Duplicate

```typescript
// ✅ Infer types from schema
const Schema = z.object({ name: z.string() });
type MyType = z.infer<typeof Schema>;

// ❌ Don't define types separately
interface MyType {
  name: string;
}
const Schema = z.object({ name: z.string() });
// Risk: Types and schema can diverge
```

### 3. Compose Schemas

```typescript
// ✅ Reuse common patterns
const IdParams = z.object({ id: z.uuid() });
const StoreIdParams = IdParams.extend({ storeId: z.uuid() });

// ✅ Share pagination
const BaseQuery = paginationQuerySchema;
const ProductQuery = BaseQuery.extend({ category: z.string() });
```

### 4. Use Meaningful Error Messages

```typescript
const EmailSchema = z.email({
  message: 'Please provide a valid email address'
});

const PriceSchema = z.number({
  invalid_type_error: 'Price must be a number',
}).min(0, {
  message: 'Price cannot be negative'
});
```

## Resources

- [Zod Documentation](https://zod.dev)
- [Zod GitHub](https://github.com/colinhacks/zod)
- [drizzle-zod Integration](https://orm.drizzle.team/docs/zod)

---

*Next: [Biome](./biome.md) — Fast linting & formatting*
