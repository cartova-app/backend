import type { Session, User } from 'better-auth';
import type { Member, Organization } from 'better-auth/plugins';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import { auth } from '../lib/auth.js';
import { StoreIdParamsSchema } from '../schemas/stores.js';
import { getStoreById } from '../services/stores.js';

type Role = 'owner' | 'admin' | 'member';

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
  c.membership = c.user ? await auth.api.getActiveMember({ headers: c.req.raw.headers }) : null;

  return next();
});

export const requiresSignedInUser = createMiddleware(async (c, next) => {
  if (!c.user) {
    throw new HTTPException(401, { message: 'Unauthorized' });
  }

  return next();
});

export const requiresActiveOrganization = createMiddleware(async (c, next) => {
  if (!c.organizationId) {
    throw new HTTPException(403, { message: 'Forbidden' });
  }

  return next();
});

export const requiresStoreAccess = createMiddleware(async (c, next) => {
  const { storeId } = StoreIdParamsSchema.parse(c.req.param());

  if (!storeId) {
    throw new HTTPException(400, { message: 'storeId parameter is required' });
  }

  if (!c.organizationId) {
    throw new HTTPException(403, { message: 'Organization context is required' });
  }

  const store = await getStoreById(c.organizationId, storeId);

  if (!store) {
    throw new HTTPException(404, { message: 'Store not found' });
  }

  return next();
});

export const requiresRoles = (roles: Role[]) =>
  createMiddleware(async (c, next) => {
    if (!c.membership || !roles.includes(c.membership.role as Role)) {
      throw new HTTPException(403, { message: 'Forbidden' });
    }

    return next();
  });
