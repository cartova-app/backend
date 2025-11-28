import { OpenAPIHono } from '@hono/zod-openapi';
import { Scalar } from '@scalar/hono-api-reference';
import { auth } from './lib/auth.js';
import { sessionMiddleware } from './middlewares/auth.js';
import { errorHandler, notFoundHandler } from './middlewares/error-handler.js';
import { logger } from './middlewares/logger.js';
import { extendContextResponse } from './middlewares/response.js';
import productsRoutes from './routes/dashboard/products/router.js';
import storesRoutes from './routes/dashboard/stores/router.js';

const app = new OpenAPIHono();

// Global middleware: Request logging
app.use('*', logger);

app.use('*', extendContextResponse);

// Global error handler hook
app.onError(errorHandler);

// 404 Not Found handler
app.notFound(notFoundHandler);

app.doc('/docs/json', {
  openapi: '3.0.3',
  info: {
    title: 'Cartova API',
    version: '1.0.0',
    description: 'API documentation for Cartova App',
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Development server',
    },
  ],
});

app.get(
  '/docs',
  Scalar({
    sources: [
      { url: '/docs/json', title: 'Cartova API' },
      { url: '/api/auth/open-api/generate-schema', title: 'Auth API' },
    ],
    theme: 'default',
    pageTitle: 'Cartova API Docs',
  }),
);

app.get('/', (c) => {
  return c.jsonWithMeta({
    message: 'Cartova API',
    version: '1.0.0',
    status: 'running',
    docs: '/docs',
    openapi: '/docs/json',
  });
});

app.get('/health', (c) => {
  return c.jsonWithMeta({
    status: 'healthy',
  });
});

// Auth routes
app.on(['POST', 'GET'], '/api/auth/*', (c) => auth.handler(c.req.raw));

app.use('*', sessionMiddleware);

app.route('/', productsRoutes);
app.route('/', storesRoutes);

export default app;
