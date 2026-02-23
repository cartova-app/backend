# API Design

> RESTful conventions and patterns used in the Cartova API.

## Overview

The Cartova API follows REST principles with a focus on predictability, type safety, and developer experience.

## Base URL Structure

```
Production:  https://api.cartova.dev
Development: http://localhost:3000
```

## API Conventions

### URL Structure

```
/api/{domain}/{resource}/{id?}/{subresource?}
```

**Examples:**

```
GET  /api/dashboard/stores                    # List stores
POST /api/dashboard/stores                    # Create store
GET  /api/dashboard/stores/:storeId           # Get store
PUT  /api/dashboard/stores/:storeId           # Update store
DELETE /api/dashboard/stores/:storeId         # Delete store

GET  /api/dashboard/stores/:storeId/products  # List products in store
POST /api/dashboard/stores/:storeId/products  # Create product in store
```

### HTTP Methods

| Method | Purpose | Request Body | Response |
|--------|---------|--------------|----------|
| `GET` | Retrieve resources | None | Resource(s) |
| `POST` | Create resource | New resource data | Created resource |
| `PUT` | Update resource | Updated resource data | Updated resource |
| `PATCH` | Partial update | Partial data | Updated resource |
| `DELETE` | Remove resource | None | Deleted resource |

### Status Codes

| Code | Meaning | When Used |
|------|---------|-----------|
| `200` | OK | Successful GET, PUT, PATCH |
| `201` | Created | Successful POST (new resource) |
| `204` | No Content | Successful DELETE |
| `400` | Bad Request | Malformed request body |
| `401` | Unauthorized | Missing authentication |
| `403` | Forbidden | Insufficient permissions |
| `404` | Not Found | Resource doesn't exist |
| `409` | Conflict | Resource already exists |
| `422` | Unprocessable Entity | Validation failure |
| `500` | Internal Server Error | Server-side error |

## Request Formats

### Query Parameters

For filtering, pagination, and sorting:

```typescript
// GET /api/dashboard/stores?page=2&limit=20&q=electronics

interface StoreQuery {
  page?: number;      // Page number (default: 1)
  limit?: number;     // Items per page (default: 10, max: 100)
  q?: string;         // Search query
}
```

### URL Parameters

For resource identification:

```
GET /api/dashboard/stores/:storeId/products/:productId

// Router extracts these as validated strings
const { storeId, productId } = c.req.valid('param');
```

### Request Body

For creating and updating resources:

```typescript
// POST /api/dashboard/stores
// Content-Type: application/json

{
  "name": "My Store",
  "description": "A great store",
  "theme": "modern",
  "defaultCurrency": "USD"
}
```

## Response Formats

### Single Resource

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "name": "My Store",
  "description": "A great store",
  "theme": "modern",
  "defaultCurrency": "USD",
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-01-15T10:30:00Z"
}
```

### Paginated List

```json
{
  "items": [
    { "id": "...", "name": "Store 1", ... },
    { "id": "...", "name": "Store 2", ... }
  ],
  "meta": {
    "total": 45,
    "page": 1,
    "limit": 10,
    "totalPages": 5
  }
}
```

### Error Response

```json
{
  "message": "Store not found",
  "code": "NOT_FOUND",
  "statusCode": 404
}
```

### Validation Error

```json
{
  "message": "Validation failed",
  "statusCode": 422,
  "errors": [
    {
      "path": ["price"],
      "message": "Expected number, received string"
    }
  ]
}
```

## Authentication

### Session-Based Auth

Primary authentication uses HTTP-only cookies:

```http
POST /api/auth/sign-in
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepassword"
}

Response:
Set-Cookie: session=eyJhbGciOiJIUzI1NiIs...; HttpOnly; Secure; SameSite=Lax
```

Subsequent requests include the cookie automatically:

```http
GET /api/dashboard/stores
Cookie: session=eyJhbGciOiJIUzI1NiIs...
```

### Bearer Token Auth

For API consumers (mobile apps, scripts):

```http
GET /api/dashboard/stores
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

### Organization Context

Requests are scoped to the user's active organization:

```typescript
// Middleware extracts from session
c.organizationId  // Active organization ID
c.membership      // User's role in organization
```

## API Endpoints

### Authentication (`/api/auth/*`)

Handled by Better Auth:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/auth/sign-up` | POST | Register new user |
| `/api/auth/sign-in` | POST | Login |
| `/api/auth/sign-out` | POST | Logout |
| `/api/auth/session` | GET | Get current session |
| `/api/auth/forgot-password` | POST | Request password reset |
| `/api/auth/reset-password` | POST | Reset password |

### Stores (`/api/dashboard/stores`)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/stores` | GET | List all stores |
| `/stores` | POST | Create store |
| `/stores/:storeId` | GET | Get store by ID |
| `/stores/:storeId` | PUT | Update store |
| `/stores/:storeId` | DELETE | Delete store |

### Products (`/api/dashboard/stores/:storeId/products`)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/products` | GET | List products (with filters) |
| `/products` | POST | Create product |
| `/products/:productId` | GET | Get product by ID |
| `/products/:productId` | PUT | Update product |
| `/products/:productId` | DELETE | Delete product |
| `/products/:productId/images` | POST | Upload image |
| `/products/:productId/images` | DELETE | Remove image |

### Categories (`/api/dashboard/stores/:storeId/categories`)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/categories` | GET | List categories |
| `/categories` | POST | Create category |
| `/categories/:categoryId` | GET | Get category |
| `/categories/:categoryId` | PUT | Update category |
| `/categories/:categoryId` | DELETE | Delete category |

### Chatbot (`/api/dashboard/chatbot`)

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/chatbot` | POST | Send chat message |

## Route Implementation Pattern

### Router File

```typescript
// src/routes/dashboard/stores/router.ts
import { Hono } from 'hono';
import { requiresActiveOrganization, requiresSignedInUser } from '../../../middlewares/auth.js';
import { getAllStores, getStoreById, createStore, updateStore, deleteStore } from '../../../services/stores.js';
import { 
  createStoreRoute, 
  deleteStoreRoute, 
  getOrganizationStoresRoute, 
  getStoreByIdRoute, 
  updateStoreRoute 
} from './config.js';

const router = new Hono();

// Apply middleware to all routes
router.use(requiresSignedInUser, requiresActiveOrganization);

// Define routes
router.get('/', ...getOrganizationStoresRoute, async (c) => {
  const stores = await getAllStores(c.organizationId!, c.req.valid('query'));
  return c.json(stores);
});

router.get('/:storeId', ...getStoreByIdRoute, async (c) => {
  const { storeId } = c.req.valid('param');
  const store = await getStoreById(c.organizationId!, storeId);
  if (!store) throw new HttpNotFound('Store not found');
  return c.json(store);
});

router.post('/', ...createStoreRoute, async (c) => {
  const store = await createStore(c.req.valid('json'), c.organizationId!);
  return c.json(store, 201);
});

router.put('/:storeId', ...updateStoreRoute, async (c) => {
  const { storeId } = c.req.valid('param');
  const store = await getStoreById(c.organizationId!, storeId);
  if (!store) throw new HttpNotFound('Store not found');
  const updated = await updateStore(c.organizationId!, storeId, c.req.valid('json'));
  return c.json(updated);
});

router.delete('/:storeId', ...deleteStoreRoute, async (c) => {
  const { storeId } = c.req.valid('param');
  const store = await getStoreById(c.organizationId!, storeId);
  if (!store) throw new HttpNotFound('Store not found');
  const deleted = await deleteStore(c.organizationId!, storeId);
  return c.json(deleted);
});

// Nested resources
router.route('/:storeId/categories', categoriesRoutes);
router.route('/:storeId/products', productsRoutes);

export default router;
```

### Config File

```typescript
// src/routes/dashboard/stores/config.ts
import { describeRoute } from 'hono-openapi';
import { standardValidator } from '@hono/standard-validator';
import { StoreCreateSchema, StoreIdParamsSchema, StoreQuerySchema, StoreUpdateSchema } from '../../../schemas/stores.js';

export const getOrganizationStoresRoute = [
  standardValidator('query', StoreQuerySchema),
  describeRoute({
    description: 'Get all stores for the current organization',
    tags: ['Stores'],
    responses: {
      200: { description: 'List of stores' },
    },
  }),
];

export const getStoreByIdRoute = [
  standardValidator('param', StoreIdParamsSchema),
  describeRoute({
    description: 'Get a store by ID',
    tags: ['Stores'],
    responses: {
      200: { description: 'Store details' },
      404: { description: 'Store not found' },
    },
  }),
];

export const createStoreRoute = [
  standardValidator('json', StoreCreateSchema),
  describeRoute({
    description: 'Create a new store',
    tags: ['Stores'],
    responses: {
      201: { description: 'Store created' },
      409: { description: 'Domain already exists' },
    },
  }),
];
```

## OpenAPI Documentation

### Accessing Documentation

- **Swagger UI**: `http://localhost:3000/docs`
- **OpenAPI JSON**: `http://localhost:3000/docs/json`
- **Auth API**: `http://localhost:3000/api/auth/open-api/generate-schema`

### Scalar UI

We use [Scalar](https://scalar.com) for beautiful API documentation:

```typescript
app.get('/docs', Scalar({
  sources: [
    { url: '/docs/json', title: 'Cartova API' },
    { url: '/api/auth/open-api/generate-schema', title: 'Auth API' },
  ],
  theme: 'default',
  pageTitle: 'Cartova API Docs',
}));
```

## Best Practices

### 1. Consistent Error Handling

```typescript
// Use HTTP exception library
import { HttpNotFound, HttpConflict } from '@httpx/exception';

// In handlers
if (!store) throw new HttpNotFound('Store not found');
if (existingDomain) throw new HttpConflict('Domain already in use');
```

### 2. Validate Everything

```typescript
// Params
standardValidator('param', StoreIdParamsSchema)

// Query
standardValidator('query', ProductQuerySchema)

// Body
standardValidator('json', ProductCreateSchema)
```

### 3. Scope to Organization

```typescript
// Always include organization context in queries
const stores = await getAllStores(c.organizationId!, query);
const store = await getStoreById(c.organizationId!, storeId);
```

### 4. Return Created/Updated Resources

```typescript
// Return the full resource
return c.json(created, 201);  // Not just { id: created.id }
```

### 5. Use Appropriate Status Codes

```typescript
return c.json(store);           // 200 OK (default)
return c.json(created, 201);    // 201 Created
return c.json(deleted, 200);    // Or 204 No Content
```

---

*Next: [Database Schema](./database-schema.md) — Data models and relationships*
