# Drizzle ORM

> A lightweight, SQL-first TypeScript ORM with zero dependencies.

## Overview

[Drizzle ORM](https://orm.drizzle.team) is our database layer, chosen for its "if you know SQL, you know Drizzle" philosophy and powerful TypeScript inference without code generation.

## Why Drizzle?

### Philosophy: SQL-First, Type-Safe Second

Unlike ORMs that abstract away SQL, Drizzle embraces it:

| Drizzle Principle | Benefit |
|-------------------|---------|
| **Code-First Schema** | Define tables in TypeScript, infer types directly |
| **SQL-Like Syntax** | Queries mirror SQL, no abstraction confusion |
| **Zero Dependencies** | Lightweight bundle, fast cold starts |
| **No Code Generation** | Types inferred at compile time, no build step |
| **Relational Queries** | Ergonomic relation handling when needed |

### Comparison with Prisma

| Aspect | Drizzle | Prisma |
|--------|---------|--------|
| Schema Definition | TypeScript code | `.prisma` file |
| Type Safety | TypeScript inference | Generated client |
| SQL Control | Full visibility | Abstracted |
| Bundle Size | ~30KB | ~2.75MB |
| Cold Start | Fast | Slower |
| Build Step | None | `prisma generate` |

## Implementation in Cartova

### Database Connection

Simple, environment-based configuration:

```typescript
// src/lib/db.ts
import { drizzle } from 'drizzle-orm/node-postgres';
import env from '../env.js';
import * as schema from '../models/index.js';

export const db = drizzle(env.DATABASE_URL, { schema });
```

### Schema Definition

Tables are defined using Drizzle's table builders:

```typescript
// src/models/stores.ts
import { relations } from 'drizzle-orm';
import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const stores = pgTable('stores', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  logo: text(),
  description: text(),
  domain: text().unique(),
  theme: text().notNull().default('basic'),
  type: text().notNull().default('ecommerce'),
  defaultCurrency: text().notNull().default('EGP'),
  allowedCurrencies: text().array().notNull().default(['EGP']),
  createdAt: timestamp().defaultNow().notNull(),
  updatedAt: timestamp()
    .defaultNow()
    .$onUpdateFn(() => new Date())
    .notNull(),
  organizationId: text()
    .notNull()
    .references(() => organizations.id),
});
```

### Relations Definition

Type-safe relations for query building:

```typescript
// src/models/stores.ts
export const storeRelations = relations(stores, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [stores.organizationId],
    references: [organizations.id],
  }),
  products: many(products),
  categories: many(categories),
}));

// src/models/products.ts
export const productRelations = relations(products, ({ one, many }) => ({
  store: one(stores, {
    fields: [products.storeId],
    references: [stores.id],
  }),
  creator: one(users, {
    fields: [products.creatorId],
    references: [users.id],
  }),
  productCategories: many(productCategories),
}));
```

### CRUD Operations

#### Basic Queries

```typescript
// Select all stores for an organization
const stores = await db
  .select()
  .from(stores)
  .where(eq(stores.organizationId, organizationId));

// Insert a new store
const [newStore] = await db
  .insert(stores)
  .values({
    name: 'My Store',
    organizationId: orgId,
  })
  .returning();

// Update a store
const [updated] = await db
  .update(stores)
  .set({ name: 'New Name' })
  .where(eq(stores.id, storeId))
  .returning();

// Delete a store
const [deleted] = await db
  .delete(stores)
  .where(eq(stores.id, storeId))
  .returning();
```

#### Relational Queries

Drizzle's query API for eager loading:

```typescript
// Get product with relations
const product = await db.query.products.findFirst({
  where: and(
    eq(products.storeId, storeId), 
    eq(products.id, productId)
  ),
  with: {
    creator: true,             // Load user who created
    productCategories: {       // Load junction table
      with: {
        category: true,        // Include category details
      },
    },
  },
});
```

#### Complex Queries

Building dynamic queries with helper utilities:

```typescript
// src/services/products.ts
export const getAllProducts = async (storeId: string, queryObject: ProductQuery) => {
  const { q, categories = [], page = 1, limit = 10, sort = 'asc', sortBy = 'createdAt' } = queryObject;

  const where = whereBuilder()
    .filter(products.storeId, storeId)
    .search([products.name, products.description], q)
    .where(
      categories.length
        ? exists(
            db
              .select({ id: productCategories.productId })
              .from(productCategories)
              .where(
                and(
                  eq(productCategories.productId, products.id),
                  inArray(productCategories.categoryId, categories)
                ),
              ),
          )
        : undefined,
    )
    .done();

  const offset = (page - 1) * limit;

  const result = await db.query.products.findMany({
    where,
    orderBy: sort === 'asc' ? asc(products[sortBy]) : desc(products[sortBy]),
    limit,
    offset,
    with: {
      creator: true,
      productCategories: { with: { category: true } },
    },
  });

  const total = await db.$count(products, where);

  return {
    items: result,
    meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
  };
};
```

### Type Inference with Drizzle-Zod

Generate Zod schemas from Drizzle tables:

```typescript
// src/schemas/products.ts
import { createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';
import { products } from '../models/products.js';

// Create Zod schema from Drizzle table
export const ProductSchema = createSelectSchema(products, {
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

// Infer TypeScript type from schema
export type Product = z.infer<typeof ProductSchema>;
```

## Drizzle Kit (Migrations)

### Configuration

```typescript
// drizzle.config.ts
import { defineConfig } from 'drizzle-kit';
import env from './src/env';

export default defineConfig({
  out: './drizzle',
  schema: './src/models/index.ts',
  dialect: 'postgresql',
  dbCredentials: {
    url: env.DATABASE_URL,
  },
});
```

### Commands

```bash
# Generate migrations from schema changes
pnpm db:generate

# Apply migrations
pnpm db:migrate

# Push schema directly (development)
pnpm db:push

# Open Drizzle Studio (data browser)
pnpm db:studio
```

## Custom Utilities

### Where Builder

A fluent API for building complex queries:

```typescript
// src/utils/where-builder.ts
export function whereBuilder() {
  const conditions: SQL[] = [];

  return {
    filter(column: Column, value: unknown) {
      if (value !== undefined) {
        conditions.push(eq(column, value));
      }
      return this;
    },
    
    search(columns: Column[], term?: string) {
      if (term) {
        const searchConditions = columns.map(col => 
          ilike(col, `%${term}%`)
        );
        conditions.push(or(...searchConditions));
      }
      return this;
    },
    
    where(condition: SQL | undefined) {
      if (condition) conditions.push(condition);
      return this;
    },
    
    done() {
      return conditions.length ? and(...conditions) : undefined;
    },
  };
}
```

### Usage

```typescript
const where = whereBuilder()
  .filter(products.storeId, storeId)
  .search([products.name, products.description], searchTerm)
  .where(products.visible ? eq(products.visible, true) : undefined)
  .done();
```

## Best Practices

### 1. Use Relations for Eager Loading

```typescript
// ✅ Single query with relations
const store = await db.query.stores.findFirst({
  with: { products: true, categories: true },
});

// ❌ Multiple queries (N+1 problem)
const store = await db.select().from(stores).where(eq(stores.id, id));
const products = await db.select().from(products).where(eq(products.storeId, id));
```

### 2. Return from Insert/Update/Delete

```typescript
// ✅ Get the result in one query
const [created] = await db.insert(stores).values(data).returning();

// ❌ Extra query needed
await db.insert(stores).values(data);
const created = await db.select().from(stores).where(eq(stores.id, ???));
```

### 3. Use Transactions for Multi-Step Operations

```typescript
await db.transaction(async (tx) => {
  const [product] = await tx.insert(products).values(data).returning();
  
  if (categories?.length) {
    await tx.insert(productCategories).values(
      categories.map(categoryId => ({
        categoryId,
        productId: product.id,
      })),
    );
  }
});
```

### 4. Keep Schema Types Consistent

```typescript
// Export from a central index
// src/models/index.ts
export * from './auth.js';
export * from './categories.js';
export * from './product-categories.js';
export * from './products.js';
export * from './stores.js';
```

## Resources

- [Drizzle ORM Documentation](https://orm.drizzle.team)
- [Drizzle Kit (Migrations)](https://orm.drizzle.team/kit-docs/overview)
- [Drizzle-Zod Integration](https://orm.drizzle.team/docs/zod)

---

*Next: [Better Auth](./better-auth.md) — Authentication & authorization*
