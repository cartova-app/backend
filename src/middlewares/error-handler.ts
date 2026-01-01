import type { ErrorHandler, NotFoundHandler } from 'hono';
import { fromError } from '../utils/errors.js';

export const notFoundHandler: NotFoundHandler = (c) => {
  return c.errorWithMeta({
    name: 'NotFoundError',
    message: 'Resource not found',
    statusCode: 404,
    code: 'NOT_FOUND',
  });
};

export const errorHandler: ErrorHandler = (err, c) => {
  console.error(err);
  return c.errorWithMeta(fromError(err));
};
