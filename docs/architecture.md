# Architecture Overview

> A high-level guide to the Cartova Backend system design and patterns.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENT APPS                              │
│           (Web App, Mobile App, Third-party Integrations)        │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                         HONO API LAYER                           │
│  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────────────────┐ │
│  │  CORS   │→ │ Logger  │→ │  Auth   │→ │  Route Handlers     │ │
│  └─────────┘  └─────────┘  └─────────┘  └─────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                       SERVICE LAYER                              │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐ │
│  │  Stores  │  │ Products │  │Categories│  │      Emails      │ │
│  └──────────┘  └──────────┘  └──────────┘  └──────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
┌─────────────────────────────────────────────────────────────────┐
│                       DATA LAYER                                 │
│  ┌──────────────────────────┐  ┌──────────────────────────────┐ │
│  │    Drizzle ORM           │  │      External Services       │ │
│  │    (PostgreSQL)          │  │  (Resend, Ollama AI, etc.)   │ │
│  └──────────────────────────┘  └──────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

## Request Lifecycle

Every request flows through a predictable pipeline:

```
HTTP Request
     │
     ▼
┌─────────────────────┐
│   CORS Middleware   │──── Validate origin, set headers
└─────────────────────┘
     │
     ▼
┌─────────────────────┐
│  Logger Middleware  │──── Log request method, path, timing
└─────────────────────┘
     │
     ▼
┌─────────────────────┐
│ Session Middleware  │──── Extract & validate auth token
└─────────────────────┘
     │
     ▼
┌─────────────────────┐
│  Route Middleware   │──── requiresSignedInUser, requiresActiveOrganization
└─────────────────────┘
     │
     ▼
┌─────────────────────┐
│   Input Validation  │──── Zod schema validation
└─────────────────────┘
     │
     ▼
┌─────────────────────┐
│   Route Handler     │──── Business logic execution
└─────────────────────┘
     │
     ▼
┌─────────────────────┐
│   Error Handler     │──── Catch and format errors
└─────────────────────┘
     │
     ▼
HTTP Response
```

## Multi-Tenancy Model

Cartova implements organization-based multi-tenancy:

```
┌─────────────────────────────────────────────────────────────────┐
│                        ORGANIZATION A                            │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐  │
│  │     Store 1     │  │     Store 2     │  │     Store 3     │  │
│  │  ┌───────────┐  │  │  ┌───────────┐  │  │  ┌───────────┐  │  │
│  │  │ Products  │  │  │  │ Products  │  │  │  │ Products  │  │  │
│  │  │Categories │  │  │  │Categories │  │  │  │Categories │  │  │
│  │  └───────────┘  │  │  └───────────┘  │  │  └───────────┘  │  │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘  │
│                                                                  │
│  Members: owner@company.com, admin@company.com, member@...       │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                        ORGANIZATION B                            │
│  ┌─────────────────┐                                             │
│  │     Store 1     │  (Different data, fully isolated)          │
│  └─────────────────┘                                             │
└─────────────────────────────────────────────────────────────────┘
```

### Key Characteristics

- **Data Isolation**: Each organization's data is completely separate
- **Role-Based Access**: owner, admin, member roles with different permissions
- **Resource Scoping**: All queries include `organizationId` or are scoped through stores

## API Structure

### Route Organization

```
/api
├── /auth                    # Better Auth endpoints
│   ├── POST /sign-in
│   ├── POST /sign-up
│   ├── POST /sign-out
│   └── ...
│
├── /dashboard
│   ├── /stores              # Store management
│   │   ├── GET /            # List stores
│   │   ├── POST /           # Create store
│   │   ├── GET /:storeId    # Get store
│   │   ├── PUT /:storeId    # Update store
│   │   ├── DELETE /:storeId # Delete store
│   │   │
│   │   ├── /:storeId/products      # Product management
│   │   │   ├── GET /               # List products
│   │   │   ├── POST /              # Create product
│   │   │   ├── GET /:productId     # Get product
│   │   │   ├── PUT /:productId     # Update product
│   │   │   └── DELETE /:productId  # Delete product
│   │   │
│   │   └── /:storeId/categories    # Category management
│   │       └── ...
│   │
│   └── /chatbot             # AI chatbot
│       └── POST /           # Chat message
│
├── /docs                    # API documentation (Scalar)
└── /docs/json               # OpenAPI specification
```

### Response Patterns

#### Success Response

```json
{
  "id": "uuid",
  "name": "Product Name",
  "price": 29.99,
  "createdAt": "2024-01-15T10:30:00Z"
}
```

#### Paginated Response

```json
{
  "items": [...],
  "meta": {
    "total": 100,
    "page": 1,
    "limit": 10,
    "totalPages": 10
  }
}
```

#### Error Response

```json
{
  "message": "Store not found",
  "code": "NOT_FOUND",
  "statusCode": 404
}
```

## Database Architecture

### Entity Relationship Diagram

```
┌───────────────┐     ┌────────────────┐     ┌───────────────┐
│    users      │────<│   sessions     │     │  accounts     │
│   (Better     │     └────────────────┘     │  (OAuth)      │
│    Auth)      │                            └───────────────┘
└───────────────┘
        │
        │ members
        ▼
┌───────────────┐
│ organizations │
│  (workspaces) │
└───────────────┘
        │
        │
        ▼
┌───────────────┐
│    stores     │
│               │
└───────────────┘
    │         │
    │         │
    ▼         ▼
┌─────────┐ ┌────────────┐
│products │ │ categories │
└─────────┘ └────────────┘
    │              │
    └──────┬───────┘
           ▼
   ┌────────────────────┐
   │ product_categories │
   │   (junction table) │
   └────────────────────┘
```

### Key Relationships

| Relationship | Type | Description |
|-------------|------|-------------|
| User → Organizations | Many-to-Many | Via memberships |
| Organization → Stores | One-to-Many | Org owns stores |
| Store → Products | One-to-Many | Store contains products |
| Store → Categories | One-to-Many | Store-specific categories |
| Product ↔ Categories | Many-to-Many | Via junction table |

## Authentication Flow

```
┌──────────┐          ┌──────────────┐          ┌───────────┐
│  Client  │          │  Hono API    │          │ Better    │
│          │          │              │          │ Auth      │
└────┬─────┘          └──────┬───────┘          └─────┬─────┘
     │                       │                        │
     │  POST /api/auth/sign-in                        │
     │  {email, password}    │                        │
     │──────────────────────>│                        │
     │                       │   Verify credentials   │
     │                       │───────────────────────>│
     │                       │                        │
     │                       │   Create session       │
     │                       │<───────────────────────│
     │                       │                        │
     │   Set-Cookie: session │                        │
     │<──────────────────────│                        │
     │                       │                        │
     │  GET /api/stores      │                        │
     │  Cookie: session      │                        │
     │──────────────────────>│                        │
     │                       │   Validate session     │
     │                       │───────────────────────>│
     │                       │                        │
     │                       │   Session + User data  │
     │                       │<───────────────────────│
     │                       │                        │
     │   {stores: [...]}     │                        │
     │<──────────────────────│                        │
```

## Error Handling Strategy

Errors are categorized and handled consistently:

```typescript
// HTTP Exceptions from @httpx/exception
throw new HttpNotFound('Store not found');
throw new HttpForbidden('Organization context required');
throw new HttpUnauthorized();
throw new HttpConflict('Store with this domain already exists');
throw new HttpUnprocessableEntity({ message: 'storeId parameter is required' });
```

### Error Categories

| Status Code | Exception | When Used |
|-------------|-----------|-----------|
| 400 | HttpBadRequest | Invalid input format |
| 401 | HttpUnauthorized | Missing/invalid authentication |
| 403 | HttpForbidden | Insufficient permissions |
| 404 | HttpNotFound | Resource doesn't exist |
| 409 | HttpConflict | Resource already exists |
| 422 | HttpUnprocessableEntity | Validation failure |
| 500 | HttpInternalServerError | Unexpected server errors |

## Deployment Architecture

The application is designed to be deployed in various environments:

### Development

```
                    ┌──────────────────────────────┐
Hot Reload (tsx) ──>│  Node.js 22 + Hono           │
                    │                              │
                    │  http://localhost:3000       │
                    └───────────────┬──────────────┘
                                    │
                                    ▼
                    ┌──────────────────────────────┐
                    │    PostgreSQL (Local)        │
                    │    localhost:5432            │
                    └──────────────────────────────┘
```

### Production

```
                    ┌──────────────────────────────┐
                    │        Load Balancer         │
                    │     api.cartova.dev          │
                    └───────────────┬──────────────┘
                                    │
                    ┌───────────────┼───────────────┐
                    ▼               ▼               ▼
            ┌──────────────┐┌──────────────┐┌──────────────┐
            │  Instance 1  ││  Instance 2  ││  Instance N  │
            │  (Stateless) ││  (Stateless) ││  (Stateless) │
            └──────┬───────┘└──────┬───────┘└──────┬───────┘
                   │               │               │
                   └───────────────┼───────────────┘
                                   ▼
                    ┌──────────────────────────────┐
                    │    PostgreSQL (Managed)      │
                    │    + Connection Pooling      │
                    └──────────────────────────────┘
```

### Key Deployment Characteristics

- **Stateless Design**: No server-side state; sessions stored in database
- **Horizontal Scalability**: Add instances behind load balancer
- **Environment Configuration**: All config via environment variables
- **Health Checks**: `/health` endpoint for liveness probes

---

*Continue to the [Stack Documentation](./stack/hono.md) for detailed technology breakdowns.*
