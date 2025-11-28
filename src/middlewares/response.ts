import type { RouteConfig, RouteConfigToTypedResponse } from '@hono/zod-openapi';
import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type { ApiError } from '../schemas/response.js';

declare module 'hono' {
  interface Context {
    jsonWithMeta: <R extends RouteConfig>(
      this: Context,
      data: unknown,
      statusCode?: ContentfulStatusCode,
    ) => RouteConfigToTypedResponse<R>;

    errorWithMeta: (this: Context, error: ApiError) => Response;
  }
}

function jsonWithMeta<R extends RouteConfig>(this: Context, data: unknown, statusCode: ContentfulStatusCode = 200) {
  return this.json(
    {
      success: true,
      data,
      meta: {
        timestamp: new Date().toISOString(),
        path: this.req.path,
        method: this.req.method,
      },
    },
    statusCode,
  ) as unknown as RouteConfigToTypedResponse<R>;
}

function errorWithMeta(this: Context, error: ApiError) {
  return this.json(
    {
      success: false,
      error: {
        message: error.message,
        code: error.code,
        details: error.details,
      },
      meta: {
        timestamp: new Date().toISOString(),
        path: this.req.path,
        method: this.req.method,
      },
    },
    error.statusCode as ContentfulStatusCode,
  );
}

export const extendContextResponse = createMiddleware(async (c, next) => {
  c.jsonWithMeta = jsonWithMeta;
  c.errorWithMeta = errorWithMeta;

  return next();
});
