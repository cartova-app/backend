import { HttpNotFound, isHttpException } from '@httpx/exception';
import type { ErrorHandler, NotFoundHandler } from 'hono';
import env from '../env.js';
import {
  ChatbotAiProviderError,
  errorResponse,
  fromError,
  logChatbotAiFailure,
} from '../utils/errors.js';

export const notFoundHandler: NotFoundHandler = (c) => {
  return errorResponse(c, new HttpNotFound());
};

export const errorHandler: ErrorHandler = (err, c) => {
  if (err instanceof ChatbotAiProviderError) {
    logChatbotAiFailure({
      scope: 'chatbot_invoke',
      requestId: err.requestId,
      providerHost: err.providerHost,
      model: err.model,
      error: err.cause ?? err,
    });
  } else if (env.NODE_ENV === 'development' || !isHttpException(err)) {
    console.error(err);
  }
  const exception = fromError(err);
  return errorResponse(c, exception);
};
