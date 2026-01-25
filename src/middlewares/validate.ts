import type { ValidationTargets } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { validator } from 'hono-openapi';
import type { ZodType } from 'zod';

export function validate<P extends keyof ValidationTargets, T extends ZodType>(part: P, schema: T) {
  return validator(part, schema, (result, c) => {
    if (!result.success) {
      const exception = new HTTPException(422, {
        message: 'Validation Error',
        cause: result.error,
      });
      return c.json(exception, exception.status);
    }
  });
}
