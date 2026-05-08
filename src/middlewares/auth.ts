import { HttpForbidden, HttpNotFound, HttpUnauthorized } from '@httpx/exception';
import type { Session, User } from 'better-auth';
import type { Member, Organization } from 'better-auth/plugins';
import { createMiddleware } from 'hono/factory';
import { auth } from '../lib/auth.js';
import { StoreIdParamsSchema } from '../schemas/stores.js';
import { getStoreById } from '../services/stores.js';

type OrgRole = Member['role'];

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
  const headers = c.req.raw.headers;
  const session = await auth.api.getSession({ headers });

  c.user = session?.user ?? null;
  c.session = session?.session ?? null;
  c.organizationId = session?.session?.activeOrganizationId ?? null;
  c.organization = null;
  c.membership = null;

  if (c.organizationId) {
    const [membership, organization] = await Promise.all([
      auth.api.getActiveMember({ headers }),
      auth.api.getFullOrganization({ headers }),
    ]);

    c.membership = membership;
    c.organization = organization;
  }

  return next();
});

export const requiresSignedInUser = createMiddleware(async (c, next) => {
  if (!c.user) {
    throw new HttpUnauthorized();
  }

  return next();
});

export const requiresActiveOrganization = createMiddleware(async (c, next) => {
  if (!c.organizationId) {
    throw new HttpForbidden({ message: 'You should have an active organization to access this resource' });
  }

  return next();
});

export const requiresStoreAccess = createMiddleware(async (c, next) => {
  const { storeId } = StoreIdParamsSchema.parse(c.req.param());

  if (!c.organizationId) {
    throw new HttpForbidden({ message: 'You should have an active organization to access this resource' });
  }

  const store = await getStoreById(c.organizationId, storeId);

  if (!store) {
    throw new HttpNotFound({ message: 'Store not found' });
  }

  return next();
});

export const requiresRoles = (roles: OrgRole[]) =>
  createMiddleware(async (c, next) => {
    if (!c.membership || !roles.includes(c.membership.role)) {
      throw new HttpForbidden({ message: 'Insufficient organization role' });
    }

    return next();
  });
