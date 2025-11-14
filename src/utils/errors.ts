import { HTTPException } from 'hono/http-exception';
import { ZodError } from 'zod';
import env from '../env.js';
import type { ApiError } from '../schemas/response.js';

/**
 * Extracts error information from different error types
 */
export function fromError(err: Error): ApiError {
  // Handle HTTPException from Hono
  if (err instanceof HTTPException) {
    return {
      name: err.name,
      message: err.message,
      statusCode: err.status,
      code: 'HTTP_EXCEPTION',
      details: err.getResponse(),
    };
  }

  // Handle Zod validation errors (from OpenAPIHono)
  if (err instanceof ZodError) {
    return {
      name: 'ValidationError',
      message: 'Validation error',
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      details: err.issues.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
        code: e.code,
      })),
    };
  }

  // Handle custom ApiError
  if ('statusCode' in err && (err as ApiError).statusCode) {
    const apiError = err as ApiError;
    return {
      name: apiError.name,
      message: apiError.message,
      statusCode: apiError.statusCode ?? 500,
      code: apiError.code || 'API_ERROR',
      details: apiError.details,
    };
  }

  // Handle unexpected errors
  const isDevelopment = env.NODE_ENV !== 'production';
  return {
    name: isDevelopment ? err.name : 'InternalServerError',
    message: isDevelopment ? err.message : 'Internal server error',
    statusCode: 500,
    code: 'INTERNAL_SERVER_ERROR',
    details: isDevelopment
      ? {
          stack: err.stack,
          name: err.name,
        }
      : undefined,
  };
}
