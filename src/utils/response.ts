import type { Context } from 'hono';
import type { ApiResponse } from '../schemas/response.js';

/**
 * Helper to return a success response from a Hono context
 */
export function successResponse<T>(
  c: Context,
  data: T,
  statusCode: number = 200,
) {
  const response: ApiResponse<T> = {
    success: true,
    data,
    meta: {
      timestamp: new Date().toISOString(),
      path: c.req.path,
      method: c.req.method,
    },
  };
  return c.json(response, statusCode as any) as any;
}

/**
 * Helper to return an error response from a Hono context
 */
export function errorResponse(
  c: Context,
  message: string,
  statusCode: number = 500,
  code?: string,
  details?: unknown,
) {
  const error: ApiResponse['error'] = {
    message,
  };
  if (code) {
    error.code = code;
  }
  if (details !== undefined) {
    error.details = details;
  }

  const response: ApiResponse = {
    success: false,
    error,
    meta: {
      timestamp: new Date().toISOString(),
      path: c.req.path,
      method: c.req.method,
    },
  };
  return c.json(response, statusCode as any);
}

