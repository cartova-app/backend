import { HttpNotFound } from '@httpx/exception';
import type { ErrorHandler, NotFoundHandler } from 'hono';
import { errorResponse, fromError } from '../utils/errors.js';

export const notFoundHandler: NotFoundHandler = (c) => {
  return errorResponse(c, new HttpNotFound());
};

export const errorHandler: ErrorHandler = (err, c) => {
  console.error(err);
  const exception = fromError(err);
  return errorResponse(c, exception);
};
