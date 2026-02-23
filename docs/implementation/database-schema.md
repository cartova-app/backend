# Database Schema

> Data models, relationships, and schema design decisions.

## Overview

Cartova uses PostgreSQL with Drizzle ORM. The schema supports multi-tenant e-commerce with organization-based data isolation.

## Entity Relationship Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          AUTHENTICATION                                  │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  ┌──────────────┐      ┌───────────────┐      ┌───────────────┐        │
│  │    users     │──────│   sessions    │      │   accounts    │        │
│  │              │      │               │      │   (OAuth)     │        │
│  └──────────────┘      └───────────────┘      └───────────────┘        │
│         │                                                               │
│         │ members (junction)                                            │
│         ▼                                                               │
│  ┌──────────────────┐                                                   │
│  │  organizations   │──────────────────────────────┐                    │
│  │                  │                              │                    │
│  └──────────────────┘                              │                    │
│         │                                          │                    │
│         │                                   invitations                 │
│         │                                          │                    │
│         ▼                                          ▼                    │
│  ┌──────────────────┐                    ┌───────────────┐             │
│  │     members      │                    │  invitations  │             │
│  │  (org members)   │                    │  (pending)    │             │
│  └──────────────────┘                    └───────────────┘             │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────┐
│                            E-COMMERCE                                    │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                          │
│  organizations                                                           │
│       │                                                                  │
│       │ (1:N)                                                            │
│       ▼                                                                  │
│  ┌──────────────┐                                                       │
│  │    stores    │                                                       │
│  └──────────────┘                                                       │
│       │                                                                  │
│       ├─────────────────────────────────────┐                           │
│       │ (1:N)                               │ (1:N)                     │
│       ▼                                     ▼                           │
│  ┌──────────────┐                    ┌──────────────┐                   │
│  │   products   │                    │  categories  │                   │
│  └──────────────┘                    └──────────────┘                   │
│       │                                     │                           │
│       │                                     │                           │
│       └───────────────┬─────────────────────┘                           │
│                       │ (M:N)                                            │
│                       ▼                                                  │
│              ┌─────────────────────┐                                    │
│              │ product_categories  │                                    │
│              │   (junction table)  │                                    │
│              └─────────────────────┘                                    │
│                                                                          │
└─────────────────────────────────────────────────────────────────────────┘
```

## Core Tables

### Authentication Tables (Better Auth)

#### users

The base user table managed by Better Auth:

```typescript
// src/models/auth.ts
export const users = pgTable('users', {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique(),
  emailVerified: boolean().default(false).notNull(),
  image: text(),
  createdAt: timestamp().defaultNow().notNull(),
  updatedAt: timestamp().defaultNow().notNull(),
});
```

| Column | Type | Description |
|--------|------|-------------|
| `id` | text (PK) | UUID-like identifier |
| `name` | text | User's display name |
| `email` | text (unique) | Login email |
| `emailVerified` | boolean | Email verification status |
| `image` | text | Profile image URL |
| `createdAt` | timestamp | Account creation time |
| `updatedAt` | timestamp | Last update time |

#### sessions

Active user sessions:

```typescript
export const sessions = pgTable('sessions', {
  id: text().primaryKey(),
  expiresAt: timestamp().notNull(),
  token: text().unique(),
  createdAt: timestamp(),
  updatedAt: timestamp(),
  ipAddress: text(),
  userAgent: text(),
  userId: text().notNull().references(() => users.id),
  activeOrganizationId: text(),
});
```

| Column | Type | Description |
|--------|------|-------------|
| `id` | text (PK) | Session identifier |
| `token` | text (unique) | Session token (in cookie) |
| `expiresAt` | timestamp | Session expiration |
| `userId` | text (FK) | User who owns session |
| `activeOrganizationId` | text | Currently active org |
| `ipAddress` | text | Client IP for security |
| `userAgent` | text | Browser/client info |

#### organizations

Workspaces that group users and resources:

```typescript
export const organizations = pgTable('organizations', {
  id: text().primaryKey(),
  name: text().notNull(),
  slug: text().unique(),
  logo: text(),
  createdAt: timestamp().defaultNow().notNull(),
  metadata: text(),
});
```

| Column | Type | Description |
|--------|------|-------------|
| `id` | text (PK) | Organization identifier |
| `name` | text | Display name |
| `slug` | text (unique) | URL-friendly identifier |
| `logo` | text | Logo image URL |
| `metadata` | text | JSON metadata |

#### members

Junction table linking users to organizations:

```typescript
export const members = pgTable('members', {
  id: text().primaryKey(),
  organizationId: text().notNull().references(() => organizations.id),
  userId: text().notNull().references(() => users.id),
  role: text().notNull(),
  createdAt: timestamp().defaultNow().notNull(),
});
```

| Column | Type | Description |
|--------|------|-------------|
| `id` | text (PK) | Membership identifier |
| `organizationId` | text (FK) | Organization |
| `userId` | text (FK) | User |
| `role` | text | "owner", "admin", or "member" |

### E-Commerce Tables

#### stores

Individual stores within an organization:

```typescript
// src/models/stores.ts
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

| Column | Type | Default | Description |
|--------|------|---------|-------------|
| `id` | uuid (PK) | random | Store identifier |
| `name` | text | required | Store name |
| `logo` | text | null | Logo image URL |
| `description` | text | null | Store description |
| `domain` | text (unique) | null | Custom domain |
| `theme` | text | 'basic' | UI theme |
| `type` | text | 'ecommerce' | Store type |
| `defaultCurrency` | text | 'EGP' | Default currency code |
| `allowedCurrencies` | text[] | ['EGP'] | Supported currencies |
| `organizationId` | text (FK) | required | Parent organization |

#### products

Products sold in a store:

```typescript
// src/models/products.ts
export const products = pgTable('products', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  description: text(),
  price: doublePrecision().notNull(),
  visible: boolean().notNull().default(true),
  images: text().array().notNull().default([]),
  quantity: integer().notNull().default(0),
  createdAt: timestamp().defaultNow().notNull(),
  updatedAt: timestamp()
    .defaultNow()
    .$onUpdateFn(() => new Date())
    .notNull(),
  storeId: uuid()
    .notNull()
    .references(() => stores.id),
  creatorId: text()
    .notNull()
    .references(() => users.id),
});
```

| Column | Type | Default | Description |
|--------|------|---------|-------------|
| `id` | uuid (PK) | random | Product identifier |
| `name` | text | required | Product name |
| `description` | text | null | Product description |
| `price` | double | required | Price in default currency |
| `visible` | boolean | true | Published status |
| `images` | text[] | [] | Image URLs |
| `quantity` | integer | 0 | Stock quantity |
| `storeId` | uuid (FK) | required | Parent store |
| `creatorId` | text (FK) | required | User who created |

#### categories

Product categories per store:

```typescript
// src/models/categories.ts
export const categories = pgTable('categories', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  description: text(),
  image: text(),
  createdAt: timestamp().defaultNow().notNull(),
  updatedAt: timestamp()
    .defaultNow()
    .$onUpdateFn(() => new Date())
    .notNull(),
  storeId: uuid()
    .notNull()
    .references(() => stores.id),
});
```

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Category identifier |
| `name` | text | Category name |
| `description` | text | Optional description |
| `image` | text | Category image URL |
| `storeId` | uuid (FK) | Parent store |

#### product_categories

Many-to-many junction between products and categories:

```typescript
// src/models/product-categories.ts
export const productCategories = pgTable('product_categories', {
  id: uuid().primaryKey().defaultRandom(),
  productId: uuid()
    .notNull()
    .references(() => products.id, { onDelete: 'cascade' }),
  categoryId: uuid()
    .notNull()
    .references(() => categories.id, { onDelete: 'cascade' }),
  createdAt: timestamp().defaultNow().notNull(),
});
```

| Column | Type | Description |
|--------|------|-------------|
| `id` | uuid (PK) | Relation identifier |
| `productId` | uuid (FK) | Product reference |
| `categoryId` | uuid (FK) | Category reference |

**Cascade Delete:** When a product or category is deleted, junction records are automatically removed.

## Relations

### Defining Relations in Drizzle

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

// src/models/product-categories.ts
export const productCategoryRelations = relations(productCategories, ({ one }) => ({
  product: one(products, {
    fields: [productCategories.productId],
    references: [products.id],
  }),
  category: one(categories, {
    fields: [productCategories.categoryId],
    references: [categories.id],
  }),
}));
```

### Querying with Relations

```typescript
// Load product with all related data
const product = await db.query.products.findFirst({
  where: eq(products.id, productId),
  with: {
    store: true,
    creator: true,
    productCategories: {
      with: {
        category: true,
      },
    },
  },
});

// Result includes:
// product.store.name
// product.creator.email
// product.productCategories[0].category.name
```

## Schema Design Decisions

### UUIDs for Resource IDs

```typescript
id: uuid().primaryKey().defaultRandom()
```

**Why UUIDs?**
- No sequential ID guessing attacks
- Safe to expose in URLs
- Works with distributed systems
- Generated at application level

### Text IDs for Auth Entities

```typescript
id: text().primaryKey()
```

**Why text for Better Auth?**
- Better Auth generates its own IDs
- Compatibility with the library's expectations
- May include metadata in ID format

### Timestamps with Auto-Update

```typescript
createdAt: timestamp().defaultNow().notNull(),
updatedAt: timestamp()
  .defaultNow()
  .$onUpdateFn(() => new Date())
  .notNull(),
```

- `createdAt`: Set once on insert
- `updatedAt`: Auto-updates on any change

### Array Fields

```typescript
images: text().array().notNull().default([]),
allowedCurrencies: text().array().notNull().default(['EGP']),
```

PostgreSQL arrays are used for:
- Product images (ordered list of URLs)
- Allowed currencies (set of currency codes)

### Soft Referential Integrity

Organization ID in stores isn't a formal FK to allow Better Auth to manage its tables independently:

```typescript
organizationId: text()
  .notNull()
  .references(() => organizations.id),
```

## Indexes (Implicit)

Drizzle/PostgreSQL automatically creates indexes for:
- Primary keys
- Unique constraints (`domain`, `email`, `token`, etc.)
- Foreign key columns (when referenced)

## Migration Strategy

### Development

```bash
# Push schema directly to database
pnpm db:push
```

### Production

```bash
# Generate migration files
pnpm db:generate

# Apply migrations
pnpm db:migrate
```

## Data Integrity Rules

1. **Organization Scoping**: All resources query by `organizationId`
2. **Cascade Deletes**: Junction tables clean up automatically
3. **Required References**: All FKs are NOT NULL
4. **Unique Constraints**: Domains, emails, slugs are unique
5. **Default Values**: Sensible defaults reduce null handling

---

*Return to [Architecture Overview](../architecture.md) for system design.*
