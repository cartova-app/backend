import { serve } from '@hono/node-server';
import app from './app.js';
import env from './env.js';
import { checkOllamaHealth } from './lib/ai/health.js';

if (env.NODE_ENV === 'production') {
  void checkOllamaHealth().then((result) => {
    if (!result.ok) {
      console.warn(`[ollama] startup health check failed: ${result.error}`);
    }
  });
}

serve({ fetch: app.fetch, port: env.PORT }, () => {
  console.log(` Server is running on http://localhost:${env.PORT}`);
  console.log(` API Documentation: http://localhost:${env.PORT}/docs`);
  console.log(` OpenAPI JSON: http://localhost:${env.PORT}/docs/json`);
});
