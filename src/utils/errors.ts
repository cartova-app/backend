import {
  type HttpErrorStatusCode,
  HttpException,
  HttpUnprocessableEntity,
  type HttpValidationIssue,
  isHttpException,
} from '@httpx/exception';
import type { Context } from 'hono';
import { HTTPException as HonoHttpException } from 'hono/http-exception';
import { ZodError } from 'zod';

export function errorResponse(c: Context, err: HttpException) {
  const formattedError = {
    name: err.name,
    message: err.message,
    statusCode: err.statusCode,
    code: err.code,
    errorId: err.errorId,
    method: c.req.method as 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'OPTIONS' | 'HEAD',
    url: c.req.url,
    issues: (err as HttpUnprocessableEntity).issues,
    cause: undefined,
    stack: undefined,
  } satisfies HttpException | HttpUnprocessableEntity;
  return c.json(formattedError as unknown, err.statusCode as HttpErrorStatusCode);
}

export function fromValidationIssues(issues: HttpValidationIssue[]): HttpException {
  return new HttpUnprocessableEntity({
    message: 'Validation Error',
    issues,
  });
}

export function fromError(err: Error): HttpException {
  if (isHttpException(err)) {
    return err;
  }

  if (err instanceof HonoHttpException) {
    return new HttpException(err.status, { message: err.message, cause: err });
  }

  if (err instanceof ZodError) {
    return new HttpUnprocessableEntity({
      message: 'Validation Error',
      cause: err,
      issues: err.issues as HttpValidationIssue[],
    });
  }

  if (err instanceof Error) {
    return new HttpException(500, { message: err.message, cause: err });
  }

  return new HttpException(500, { message: 'Unknown error occurred' });
}
