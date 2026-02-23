# Better Auth

> A comprehensive, framework-agnostic authentication library for TypeScript.

## Overview

[Better Auth](https://better-auth.com) powers Cartova's authentication and authorization, providing a complete solution for user management, sessions, and organization-based multi-tenancy.

## Why Better Auth?

### Philosophy: Complete, Not Complicated

Better Auth provides enterprise-grade features out of the box:

| Feature | Description |
|---------|-------------|
| **Email/Password** | Built-in credential authentication |
| **OAuth Providers** | Google, GitHub, Discord, etc. |
| **Organizations** | Multi-tenant team workspaces |
| **Role-Based Access** | Owner, admin, member roles |
| **Session Management** | Automatic session handling |
| **Email Workflows** | Password reset, invitations |
| **Rate Limiting** | Built-in protection |
| **TypeScript-First** | Full type inference |

### Why Not Auth.js/NextAuth?

| Aspect | Better Auth | Auth.js |
|--------|-------------|---------|
| Organizations | Built-in plugin | Not included |
| Multi-tenancy | First-class support | Manual implementation |
| Database Adapters | Native Drizzle support | Requires adapter |
| Framework Support | Hono, Express, Next.js, etc. | Primarily Next.js |

## Implementation in Cartova

### Configuration

Central auth configuration with plugins:

```typescript
// src/lib/auth.ts
import { betterAuth } from 'better-auth';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { bearer, openAPI, organization } from 'better-auth/plugins';
import { db } from './db.js';
import env from '../env.js';
import { 
  sendForgotPasswordEmail, 
  sendOrganizationInvitationEmail 
} from '../services/emails.js';

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    usePlural: true,     // 'users' instead of 'user'
    camelCase: true,     // camelCase column names
  }),

  emailAndPassword: {
    enabled: true,
    sendResetPassword: async ({ user, url }) => {
      await sendForgotPasswordEmail(user.name, user.email, url);
    },
  },

  trustedOrigins: [env.CLIENT_URL, 'http://localhost:5173'],

  plugins: [
    openAPI(),           // Generate OpenAPI docs
    bearer(),            // Bearer token support
    organization({       // Multi-tenant organizations
      async sendInvitationEmail(data) {
        const inviteLink = `${env.CLIENT_URL}/accept-invitation/${data.id}`;
        await sendOrganizationInvitationEmail({
          email: data.email,
          invitedByUsername: data.inviter.user.name,
          invitedByEmail: data.inviter.user.email,
          teamName: data.organization.name,
          inviteLink,
        });
      },
    }),
  ],
});
```

### Database Tables

Better Auth automatically creates these tables:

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

export const organizations = pgTable('organizations', {
  id: text().primaryKey(),
  name: text().notNull(),
  slug: text().unique(),
  logo: text(),
  createdAt: timestamp().defaultNow().notNull(),
  metadata: text(),
});

export const members = pgTable('members', {
  id: text().primaryKey(),
  organizationId: text().notNull().references(() => organizations.id),
  userId: text().notNull().references(() => users.id),
  role: text().notNull(),          // 'owner', 'admin', 'member'
  createdAt: timestamp().defaultNow().notNull(),
});

export const invitations = pgTable('invitations', {
  id: text().primaryKey(),
  organizationId: text().notNull().references(() => organizations.id),
  email: text().notNull(),
  role: text(),
  status: text().notNull(),        // 'pending', 'accepted', 'canceled'
  expiresAt: timestamp().notNull(),
  inviterId: text().notNull().references(() => users.id),
});
```

### Route Integration

Better Auth handles its own routes:

```typescript
// src/app.ts
// Auth routes are handled by Better Auth
app.on(['POST', 'GET'], '/api/auth/*', (c) => auth.handler(c.req.raw));

// Available endpoints:
// POST /api/auth/sign-up
// POST /api/auth/sign-in
// POST /api/auth/sign-out
// GET  /api/auth/session
// POST /api/auth/forgot-password
// POST /api/auth/reset-password
// POST /api/auth/organization/create
// POST /api/auth/organization/invite
// ...and more
```

### Session Middleware

Custom middleware extracts session data:

```typescript
// src/middlewares/auth.ts
import type { Session, User } from 'better-auth';
import type { Member, Organization } from 'better-auth/plugins';
import { createMiddleware } from 'hono/factory';
import { auth } from '../lib/auth.js';

// Extend Hono's context types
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
  c.membership = c.user 
    ? await auth.api.getActiveMember({ headers: c.req.raw.headers }) 
    : null;

  return next();
});
```

### Authorization Middleware

Composable middleware for protection:

```typescript
// src/middlewares/auth.ts
import { HttpForbidden, HttpNotFound, HttpUnauthorized } from '@httpx/exception';

// Require authenticated user
export const requiresSignedInUser = createMiddleware(async (c, next) => {
  if (!c.user) {
    throw new HttpUnauthorized();
  }
  return next();
});

// Require active organization context
export const requiresActiveOrganization = createMiddleware(async (c, next) => {
  if (!c.organizationId) {
    throw new HttpForbidden();
  }
  return next();
});

// Require specific store access
export const requiresStoreAccess = createMiddleware(async (c, next) => {
  const { storeId } = StoreIdParamsSchema.parse(c.req.param());
  
  if (!c.organizationId) {
    throw new HttpForbidden({ message: 'Organization context is required' });
  }

  const store = await getStoreById(c.organizationId, storeId);
  
  if (!store) {
    throw new HttpNotFound({ message: 'Store not found' });
  }

  return next();
});

// Require specific roles
export const requiresRoles = (roles: Role[]) =>
  createMiddleware(async (c, next) => {
    if (!c.membership || !roles.includes(c.membership.role as Role)) {
      throw new HttpForbidden();
    }
    return next();
  });

// Usage:
type Role = 'owner' | 'admin' | 'member';

router.delete('/:id', requiresRoles(['owner', 'admin']), async (c) => {
  // Only owners and admins can delete
});
```

## Organization Flow

### Creating Organizations

When users sign up, they can create organizations:

```
User Signs Up
     │
     ▼
Creates Organization  ────────>  User becomes 'owner'
     │
     ▼
Invites Team Members  ────────>  Send invitation emails
     │
     ▼
Members Join  ────────────────>  Assigned 'member' role
```

### Member Roles

| Role | Permissions |
|------|-------------|
| **Owner** | Full control, delete organization, manage roles |
| **Admin** | Manage stores, products, invite members |
| **Member** | View and edit assigned resources |

### Invitations

Better Auth handles the invitation lifecycle:

```typescript
// Sending invitations (configured in auth setup)
organization({
  async sendInvitationEmail(data) {
    await sendOrganizationInvitationEmail({
      email: data.email,
      invitedByUsername: data.inviter.user.name,
      invitedByEmail: data.inviter.user.email,
      teamName: data.organization.name,
      inviteLink: `${env.CLIENT_URL}/accept-invitation/${data.id}`,
    });
  },
}),
```

## Security Features

### Built-in Protections

1. **Session Security**
   - Secure, HTTP-only cookies
   - Session expiration and rotation
   - IP and user agent tracking

2. **Password Security**
   - Automatic hashing (bcrypt)
   - Password reset with expiring tokens

3. **Rate Limiting**
   - Built-in limits on auth endpoints
   - Prevents brute force attacks

4. **CSRF Protection**
   - Token-based CSRF prevention

### Trusted Origins

Only allow requests from known origins:

```typescript
trustedOrigins: [
  env.CLIENT_URL,           // Production client
  'http://localhost:5173',  // Development
],
```

## OpenAPI Documentation

Better Auth exposes its own OpenAPI spec:

```typescript
// In Scalar documentation
app.get('/docs', Scalar({
  sources: [
    { url: '/docs/json', title: 'Cartova API' },
    { url: '/api/auth/open-api/generate-schema', title: 'Auth API' },
  ],
}));
```

## Best Practices

### 1. Always Check Organization Context

```typescript
// ✅ Scope queries to organization
const stores = await getAllStores(c.organizationId!, query);

// ❌ Never allow unscoped queries
const stores = await getAllStores(query); // Dangerous!
```

### 2. Layer Authorization Middleware

```typescript
// ✅ Compose middleware for clear protection
router.use(requiresSignedInUser);
router.use(requiresActiveOrganization);
router.delete('/:id', requiresRoles(['owner']), handler);

// ❌ Inline auth checks are error-prone
router.delete('/:id', async (c) => {
  if (!c.user) return c.json({ error: 'Unauthorized' }, 401);
  if (c.membership?.role !== 'owner') return c.json({ error: 'Forbidden' }, 403);
  // Easy to forget checks
});
```

### 3. Use Type-Safe Context

```typescript
// Access typed session data
router.get('/me', async (c) => {
  // TypeScript knows these types
  const user: User | null = c.user;
  const org: string | null = c.organizationId;
  
  return c.json({
    user: c.user,
    organizationId: c.organizationId,
  });
});
```

## Resources

- [Better Auth Documentation](https://www.better-auth.com/)
- [Organization Plugin](https://www.better-auth.com/docs/plugins/organization)
- [Drizzle Adapter](https://www.better-auth.com/docs/adapters/drizzle)

---

*Next: [Zod](./zod.md) — Schema validation & type inference*
