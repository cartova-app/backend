import type { HttpValidationIssue } from '@httpx/exception';
import type { ValidationTargets } from 'hono';
import { validator } from 'hono-openapi';
import type { ZodType } from 'zod';
import { errorResponse, fromValidationIssues } from '../utils/errors.js';

export function validate<P extends keyof ValidationTargets, T extends ZodType>(part: P, schema: T) {
  return validator(part, schema, (result, c) => {
    if (!result.success) {
      const exception = fromValidationIssues(result.error as HttpValidationIssue[]);
      return errorResponse(c, exception);
    }
  });
}
