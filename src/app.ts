import { OpenAPIHono } from '@hono/zod-openapi';
import { Scalar } from '@scalar/hono-api-reference';
import productsRoutes from './routes/dashboard/products/router.js';
import { logger } from './middlewares/logger.js';
import { errorHandler, notFoundHandler } from './middlewares/error-handler.js';
import { successResponse } from './utils/response.js';

const app = new OpenAPIHono();

// Global middleware: Request logging
app.use('*', logger);

// Global error handler hook
app.onError(errorHandler);

// 404 Not Found handler
app.notFound(notFoundHandler);

app.doc('/docs/json', {
  openapi: '3.0.3',
  info: {
    title: 'Cartova API',
    version: '1.0.0',
    description: 'API documentation for the dashboard (products)',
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
    url: '/docs/json',
    theme: 'default',
    pageTitle: 'Cartova API Docs',
  }),
);

app.get('/', (c) => {
  return successResponse(c, {
    message: 'Cartova API',
    version: '1.0.0',
    status: 'running',
    docs: '/docs',
    openapi: '/docs/json',
  });
});

app.get('/health', (c) => {
  return successResponse(c, {
    status: 'healthy',
  });
});

app.route('/', productsRoutes);

export default app;
