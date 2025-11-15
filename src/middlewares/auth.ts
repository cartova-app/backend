import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import { auth } from '../lib/auth.js';

declare module 'hono' {
  interface Context {
    user: typeof auth.$Infer.Session.user | null;
    session: typeof auth.$Infer.Session.session | null;
    organizationId: string | null;
  }
}

export const sessionMiddleware = createMiddleware(async (c, next) => {
  const session = await auth.api.getSession({ headers: c.req.raw.headers });

  c.user = session?.user || null;
  c.session = session?.session || null;
  c.organizationId = session?.session?.activeOrganizationId || null;

  return next();
});

export const requireSignedInUser = createMiddleware(async (c, next) => {
  if (!c.user) {
    throw new HTTPException(401, { message: 'Unauthorized' });
  }

  return next();
});

export const requireActiveOrganization = createMiddleware(async (c, next) => {
  if (!c.organizationId) {
    throw new HTTPException(403, { message: 'Forbidden' });
  }

  return next();
});
