import { serve } from '@hono/node-server';
import app from './app.js';
import env from './env.js';

serve({ fetch: app.fetch, port: env.PORT }, () => {
  console.log(` Server is running on http://localhost:${env.PORT}`);
  console.log(` API Documentation: http://localhost:${env.PORT}/docs`);
  console.log(` OpenAPI JSON: http://localhost:${env.PORT}/docs/json`);
});
