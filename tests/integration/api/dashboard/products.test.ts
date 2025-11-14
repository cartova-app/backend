import { describe, expect, it } from 'vitest';
import app from '../../../../src/app.js';
import '../../setup.js'; // Import integration test setup for database

describe('Dashboard Products API', () => {
  describe('GET /api/dashboard/products', () => {
    it('should return 200 OK with a list of products', async () => {
      const response = await app.request('/api/dashboard/products', {
        method: 'GET',
      });
      expect(response.status).toBe(200);
      const { data } = await response.json();
      expect(Array.isArray(data)).toBe(true);
    });
  });
});
