import type { ErrorHandler, NotFoundHandler } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { fromError } from '../utils/errors.js';

export const notFoundHandler: NotFoundHandler = (c) => {
  return c.json(new HTTPException(404, { message: 'Resource not found' }));
};

export const errorHandler: ErrorHandler = (err, c) => {
  console.error(err);
  return c.json(fromError(err), fromError(err).status);
};
