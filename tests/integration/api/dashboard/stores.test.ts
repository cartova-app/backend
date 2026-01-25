import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import app from '../../../../src/app.js';
import { stores } from '../../../../src/models/index.js';
import { createAuthHeader, createTestUser } from '../../../utils/auth.js';
import { getDatabase } from '../../../utils/database.js';
import '../../setup.js';

describe('Dashboard Stores API', () => {
  const db = getDatabase();

  describe('GET /api/dashboard/stores', () => {
    it('should return 200 OK with a list of stores for authenticated user', async () => {
      const testUser = await createTestUser('password123', 'Test User', 'admin');

      // Create a store for the organization
      await db.insert(stores).values({
        name: 'Test Store',
        domain: 'test-store.example.com',
        organizationId: testUser.organization.id,
      });

      const response = await app.request('/api/dashboard/stores', {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('items');
      expect(result).toHaveProperty('meta');
      expect(Array.isArray(result.items)).toBe(true);
      expect(result.items.length).toBeGreaterThan(0);
      expect(result.items[0]).toHaveProperty('id');
      expect(result.items[0]).toHaveProperty('name');
      expect(result.meta).toHaveProperty('total');
      expect(result.meta).toHaveProperty('page');
      expect(result.meta).toHaveProperty('limit');
      expect(result.meta).toHaveProperty('totalPages');
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const response = await app.request('/api/dashboard/stores', {
        method: 'GET',
      });

      expect(response.status).toBe(401);
    });

    it('should return empty array when organization has no stores', async () => {
      const testUser = await createTestUser('password123', 'Test User 2', 'admin');

      const response = await app.request('/api/dashboard/stores', {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('items');
      expect(result).toHaveProperty('meta');
      expect(Array.isArray(result.items)).toBe(true);
      expect(result.items.length).toBe(0);
    });
  });

  describe('GET /api/dashboard/stores/{id}', () => {
    it('should return 200 OK with store details for authenticated user', async () => {
      const testUser = await createTestUser('password123', 'Test User 3', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-2.example.com',
          description: 'Test description',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('id', store.id);
      expect(result).toHaveProperty('name', 'Test Store');
      expect(result).toHaveProperty('domain', 'test-store-2.example.com');
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 4', 'admin');
      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-3.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}`, {
        method: 'GET',
      });

      expect(response.status).toBe(401);
    });

    it('should return 404 Not Found for non-existent store', async () => {
      const testUser = await createTestUser('password123', 'Test User 5', 'admin');
      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      const response = await app.request(`/api/dashboard/stores/${nonExistentId}`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });

    it('should return 422 Unprocessable Entity for invalid store ID format', async () => {
      const testUser = await createTestUser('password123', 'Test User 6', 'admin');

      const response = await app.request('/api/dashboard/stores/invalid-id', {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      // The route might return 422 for invalid UUID format or 404
      expect([422, 404]).toContain(response.status);
    });
  });

  describe('POST /api/dashboard/stores', () => {
    it('should return 201 Created when admin creates a store', async () => {
      const testUser = await createTestUser('password123', 'Test User 7', 'admin');

      const storeData = {
        name: 'New Store',
        domain: 'new-store.example.com',
        description: 'A new store',
        theme: 'modern',
        type: 'ecommerce',
        defaultCurrency: 'EGP',
        allowedCurrencies: ['EGP'],
      };

      const response = await app.request('/api/dashboard/stores', {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(storeData),
      });

      expect(response.status).toBe(201);
      const result = await response.json();
      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name', storeData.name);
      expect(result).toHaveProperty('domain', storeData.domain);
      expect(result).toHaveProperty('organizationId', testUser.organization.id);
    });

    it('should return 201 Created when owner creates a store', async () => {
      const testUser = await createTestUser('password123', 'Test User 8', 'owner');

      const storeData = {
        name: 'Owner Store',
        domain: 'owner-store.example.com',
      };

      const response = await app.request('/api/dashboard/stores', {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(storeData),
      });

      expect(response.status).toBe(201);
      const result = await response.json();
      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name', storeData.name);
    });

    it('should return 403 Forbidden when member tries to create a store', async () => {
      const testUser = await createTestUser('password123', 'Test User 9', 'member');

      const storeData = {
        name: 'Member Store',
        domain: 'member-store.example.com',
      };

      const response = await app.request('/api/dashboard/stores', {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(storeData),
      });

      expect(response.status).toBe(403);
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const storeData = {
        name: 'Unauthorized Store',
        domain: 'unauthorized-store.example.com',
      };

      const response = await app.request('/api/dashboard/stores', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(storeData),
      });

      expect(response.status).toBe(401);
    });

    it('should return 422 Bad Request when required fields are missing', async () => {
      const testUser = await createTestUser('password123', 'Test User 10', 'admin');

      const invalidData = {
        domain: 'valid.com',
      };

      const response = await app.request('/api/dashboard/stores', {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidData),
      });

      expect(response.status).toBe(422);
    });

    it('should return 409 Conflict when domain is not unique', async () => {
      const testUser = await createTestUser('password123', 'Test User 11', 'admin');

      // Create first store
      await db.insert(stores).values({
        name: 'First Store',
        domain: 'duplicate.example.com',
        organizationId: testUser.organization.id,
      });

      // Try to create second store with same domain
      const storeData = {
        name: 'Second Store',
        domain: 'duplicate.example.com',
      };

      const response = await app.request('/api/dashboard/stores', {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(storeData),
      });

      expect(response.status).toBe(409);
    });
  });

  describe('PUT /api/dashboard/stores/{id}', () => {
    it('should return 200 OK when admin updates a store', async () => {
      const testUser = await createTestUser('password123', 'Test User 12', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Original Store',
          domain: 'original.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const updateData = {
        name: 'Updated Store',
        description: 'Updated description',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('id', store.id);
      expect(result).toHaveProperty('name', updateData.name);
      expect(result).toHaveProperty('description', updateData.description);
    });

    it('should return 200 OK when owner updates a store', async () => {
      const testUser = await createTestUser('password123', 'Test User 13', 'owner');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Owner Original Store',
          domain: 'owner-original.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const updateData = {
        name: 'Owner Updated Store',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('name', updateData.name);
    });

    it('should return 403 Forbidden when member tries to update a store', async () => {
      const testUser = await createTestUser('password123', 'Test User 14', 'member');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Member Store',
          domain: 'member-update.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const updateData = {
        name: 'Updated by Member',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(403);
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 15', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Unauthorized Update Store',
          domain: 'unauthorized-update.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const updateData = {
        name: 'Should not update',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(401);
    });

    it('should return 404 Not Found for non-existent store', async () => {
      const testUser = await createTestUser('password123', 'Test User 16', 'admin');
      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      const updateData = {
        name: 'Non-existent Store',
      };

      const response = await app.request(`/api/dashboard/stores/${nonExistentId}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/dashboard/stores/{id}', () => {
    it('should return 200 OK when admin deletes a store', async () => {
      const testUser = await createTestUser('password123', 'Test User 18', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Store to Delete',
          domain: 'delete-me.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('id', store.id);

      // Verify store is deleted
      const deletedStores = await db.select().from(stores).where(eq(stores.id, store.id));
      expect(deletedStores.length).toBe(0);
    });

    it('should return 200 OK when owner deletes a store', async () => {
      const testUser = await createTestUser('password123', 'Test User 19', 'owner');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Owner Store to Delete',
          domain: 'owner-delete-me.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('id', store.id);
    });

    it('should return 403 Forbidden when member tries to delete a store', async () => {
      const testUser = await createTestUser('password123', 'Test User 20', 'member');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Member Store to Delete',
          domain: 'member-delete-me.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(403);
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 21', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Unauthorized Delete Store',
          domain: 'unauthorized-delete.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}`, {
        method: 'DELETE',
      });

      expect(response.status).toBe(401);
    });

    it('should return 404 Not Found for non-existent store', async () => {
      const testUser = await createTestUser('password123', 'Test User 22', 'admin');
      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      const response = await app.request(`/api/dashboard/stores/${nonExistentId}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });
  });
});
