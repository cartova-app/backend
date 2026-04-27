import { Scalar } from '@scalar/hono-api-reference';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { openAPIRouteHandler } from 'hono-openapi';
import { auth } from './lib/auth.js';
import { sessionMiddleware } from './middlewares/auth.js';
import { errorHandler, notFoundHandler } from './middlewares/error-handler.js';
import { logger } from './middlewares/logger.js';
import chatbotRoutes from './routes/dashboard/chatbot/router.js';
import storesRoutes from './routes/dashboard/stores/router.js';
import publicStoresRoutes from './routes/public/stores/router.js';

const app = new Hono();

app.use(
  '*',
  cors({
    origin: (origin) => {
      if (origin === 'http://localhost:3001') {
        return origin;
      }
      // Allow localhost:5173 for client app (vite)
      if (origin === 'http://localhost:5173') {
        return origin;
      }
      // Allow any subdomain of cartova.dev
      if (origin.endsWith('.cartova.dev') || origin === 'https://cartova.dev') {
        return origin;
      }
      // Reject other origins
      return null;
    },
    allowHeaders: ['Authorization', 'Content-Type'],
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    maxAge: 600,
    credentials: true,
  }),
);

// Global middleware: Request logging
app.use('*', logger);

// Global error handler hook
app.onError(errorHandler);

// 404 Not Found handler
app.notFound(notFoundHandler);

app.get(
  '/docs/json',
  openAPIRouteHandler(app, {
    documentation: {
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
        {
          url: 'https://api.cartova.dev',
          description: 'Production server',
        },
      ],
    },
  }),
);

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
  return c.json({
    message: 'Cartova API',
    version: '1.0.0',
    status: 'running',
    docs: '/docs',
    openapi: '/docs/json',
  });
});

app.get('/health', (c) => {
  return c.json({
    status: 'healthy',
  });
});

// Auth routes
app.on(['POST', 'GET'], '/api/auth/*', (c) => auth.handler(c.req.raw));

// Public routes (unauthenticated access)
app.route('/api/public/stores', publicStoresRoutes);

app.use('*', sessionMiddleware);

app.route('/api/dashboard/stores', storesRoutes);
app.route('/api/dashboard/chatbot', chatbotRoutes);

export default app;
