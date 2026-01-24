import { HTTPException } from 'hono/http-exception';
import { ZodError } from 'zod';

// TODO: handle other types of errors
// TODO: fix validation error response
export function fromError(err: Error): HTTPException {
  if (err instanceof HTTPException) return err;

  if (err instanceof ZodError) {
    return new HTTPException(422, {
      message: 'Validation error',
      cause: err,
    });
  }

  return new HTTPException(500, {
    message: err.message || 'Internal server error',
    cause: err,
  });
}
