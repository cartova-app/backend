import {
  type HttpErrorStatusCode,
  HttpException,
  HttpServiceUnavailable,
  HttpUnprocessableEntity,
  type HttpValidationIssue,
  isHttpException,
} from '@httpx/exception';
import type { Context } from 'hono';
import { HTTPException as HonoHttpException } from 'hono/http-exception';
import { ZodError } from 'zod';

/** Application error code returned when the chatbot upstream (Ollama) fails. */
export const AI_PROVIDER_UNAVAILABLE_CODE = 'AI_PROVIDER_UNAVAILABLE';

/** Safe user-facing message for JSON errors and SSE stream error lines. */
export const AI_PROVIDER_UNAVAILABLE_USER_MESSAGE = 'AI provider unavailable. Please try again.';

/** Line embedded in the UI message stream when generation fails mid-flight. */
export const CHATBOT_AI_STREAM_ERROR_SSE_LINE = `${AI_PROVIDER_UNAVAILABLE_CODE}: ${AI_PROVIDER_UNAVAILABLE_USER_MESSAGE}`;

/** Structured, non-secret diagnostics for chatbot ↔ Ollama failures (invoke or stream). */
export function logChatbotAiFailure(payload: {
  scope: 'chatbot_invoke' | 'chatbot_stream';
  requestId: string;
  providerHost: string;
  model: string;
  error: unknown;
}) {
  console.error(
    JSON.stringify({
      scope: payload.scope,
      requestId: payload.requestId,
      providerHost: payload.providerHost,
      model: payload.model,
      errorName: payload.error instanceof Error ? payload.error.name : 'UnknownError',
      errorMessage: payload.error instanceof Error ? payload.error.message : String(payload.error),
    }),
  );
}

/**
 * Thrown when dashboard chatbot streaming fails during setup (before the UI stream is returned).
 * Mapped to {@link HttpServiceUnavailable} in {@link fromError}.
 */
export class ChatbotAiProviderError extends Error {
  readonly scope = 'chatbot_invoke' as const;
  readonly requestId: string;
  readonly providerHost: string;
  readonly model: string;

  constructor(params: {
    requestId: string;
    providerHost: string;
    model: string;
    cause?: unknown;
  }) {
    super('Chatbot AI provider failure', { cause: params.cause });
    this.name = 'ChatbotAiProviderError';
    this.requestId = params.requestId;
    this.providerHost = params.providerHost;
    this.model = params.model;
  }
}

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

  if (err instanceof ChatbotAiProviderError) {
    return new HttpServiceUnavailable({
      code: AI_PROVIDER_UNAVAILABLE_CODE,
      message: AI_PROVIDER_UNAVAILABLE_USER_MESSAGE,
      cause: err,
    });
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
