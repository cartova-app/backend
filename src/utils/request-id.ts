import type { Context } from 'hono';

/** Prefer client-provided correlation id; otherwise generate one for logs and errors. */
export function getRequestId(c: Context): string {
  return c.req.header('x-request-id') ?? crypto.randomUUID();
}
