import { logger as honoLogger } from 'hono/logger';

/**
 * Logger middleware using Hono's built-in logger
 * Logs requests and responses with timing information
 */
export const logger = honoLogger((message) => {
  console.log(message);
});

