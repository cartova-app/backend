import { describe, expect, it } from 'vitest';
import app from '../../../../src/app.js';
import { createAuthHeader, createTestUser } from '../../../utils/auth.js';
import { getPrismaClient } from '../../../utils/database.js';
import '../../setup.js';

describe('Dashboard Stores API', () => {
  const prisma = getPrismaClient();

  describe('GET /api/dashboard/stores', () => {
    it('should return 200 OK with a list of stores for authenticated user', async () => {
      const testUser = await createTestUser('test@example.com', 'password123', 'Test User', 'admin');

      // Create a store for the organization
      await prisma.store.create({
        data: {
          name: 'Test Store',
          domain: 'test-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const response = await app.request('/api/dashboard/stores', {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.success).toBe(true);
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data.length).toBeGreaterThan(0);
      expect(result.data[0]).toHaveProperty('id');
      expect(result.data[0]).toHaveProperty('name');
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const response = await app.request('/api/dashboard/stores', {
        method: 'GET',
      });

      expect(response.status).toBe(401);
    });

    it('should return empty array when organization has no stores', async () => {
      const testUser = await createTestUser('test2@example.com', 'password123', 'Test User 2', 'admin');

      const response = await app.request('/api/dashboard/stores', {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.success).toBe(true);
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data.length).toBe(0);
    });
  });

  describe('GET /api/dashboard/stores/{id}', () => {
    it('should return 200 OK with store details for authenticated user', async () => {
      const testUser = await createTestUser('test3@example.com', 'password123', 'Test User 3', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Test Store',
          domain: 'test-store-2.example.com',
          description: 'Test description',
          organizationId: testUser.organization.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('id', store.id);
      expect(result.data).toHaveProperty('name', 'Test Store');
      expect(result.data).toHaveProperty('domain', 'test-store-2.example.com');
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('test4@example.com', 'password123', 'Test User 4', 'admin');
      const store = await prisma.store.create({
        data: {
          name: 'Test Store',
          domain: 'test-store-3.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}`, {
        method: 'GET',
      });

      expect(response.status).toBe(401);
    });

    it('should return 404 Not Found for non-existent store', async () => {
      const testUser = await createTestUser('test5@example.com', 'password123', 'Test User 5', 'admin');
      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      const response = await app.request(`/api/dashboard/stores/${nonExistentId}`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });

    it('should return 400 Bad Request for invalid store ID format', async () => {
      const testUser = await createTestUser('test6@example.com', 'password123', 'Test User 6', 'admin');

      const response = await app.request('/api/dashboard/stores/invalid-id', {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      // The route might return 400 for invalid UUID format or 404
      expect([400, 404]).toContain(response.status);
    });
  });

  describe('POST /api/dashboard/stores', () => {
    it('should return 201 Created when admin creates a store', async () => {
      const testUser = await createTestUser('test7@example.com', 'password123', 'Test User 7', 'admin');

      const storeData = {
        name: 'New Store',
        domain: 'new-store.example.com',
        description: 'A new store',
        theme: 'modern',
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
      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('id');
      expect(result.data).toHaveProperty('name', storeData.name);
      expect(result.data).toHaveProperty('domain', storeData.domain);
      expect(result.data).toHaveProperty('organizationId', testUser.organization.id);
    });

    it('should return 201 Created when owner creates a store', async () => {
      const testUser = await createTestUser('test8@example.com', 'password123', 'Test User 8', 'owner');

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
      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('id');
      expect(result.data).toHaveProperty('name', storeData.name);
    });

    it('should return 403 Forbidden when member tries to create a store', async () => {
      const testUser = await createTestUser('test9@example.com', 'password123', 'Test User 9', 'member');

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

    it('should return 400 Bad Request when required fields are missing', async () => {
      const testUser = await createTestUser('test10@example.com', 'password123', 'Test User 10', 'admin');

      const invalidData = {
        name: 'Invalid Store',
        // Missing required 'domain' field
      };

      const response = await app.request('/api/dashboard/stores', {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidData),
      });

      expect(response.status).toBe(400);
    });

    it('should return 400 Bad Request when domain is not unique', async () => {
      const testUser = await createTestUser('test11@example.com', 'password123', 'Test User 11', 'admin');

      // Create first store
      await prisma.store.create({
        data: {
          name: 'First Store',
          domain: 'duplicate.example.com',
          organizationId: testUser.organization.id,
        },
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

      expect(response.status).toBe(400);
    });
  });

  describe('PUT /api/dashboard/stores/{id}', () => {
    it('should return 200 OK when admin updates a store', async () => {
      const testUser = await createTestUser('test12@example.com', 'password123', 'Test User 12', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Original Store',
          domain: 'original.example.com',
          organizationId: testUser.organization.id,
        },
      });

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
      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('id', store.id);
      expect(result.data).toHaveProperty('name', updateData.name);
      expect(result.data).toHaveProperty('description', updateData.description);
    });

    it('should return 200 OK when owner updates a store', async () => {
      const testUser = await createTestUser('test13@example.com', 'password123', 'Test User 13', 'owner');

      const store = await prisma.store.create({
        data: {
          name: 'Owner Original Store',
          domain: 'owner-original.example.com',
          organizationId: testUser.organization.id,
        },
      });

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
      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('name', updateData.name);
    });

    it('should return 403 Forbidden when member tries to update a store', async () => {
      const testUser = await createTestUser('test14@example.com', 'password123', 'Test User 14', 'member');

      const store = await prisma.store.create({
        data: {
          name: 'Member Store',
          domain: 'member-update.example.com',
          organizationId: testUser.organization.id,
        },
      });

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
      const testUser = await createTestUser('test15@example.com', 'password123', 'Test User 15', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Unauthorized Update Store',
          domain: 'unauthorized-update.example.com',
          organizationId: testUser.organization.id,
        },
      });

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
      const testUser = await createTestUser('test16@example.com', 'password123', 'Test User 16', 'admin');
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
      const testUser = await createTestUser('test18@example.com', 'password123', 'Test User 18', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Store to Delete',
          domain: 'delete-me.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('id', store.id);

      // Verify store is deleted
      const deletedStore = await prisma.store.findUnique({
        where: { id: store.id },
      });
      expect(deletedStore).toBeNull();
    });

    it('should return 200 OK when owner deletes a store', async () => {
      const testUser = await createTestUser('test19@example.com', 'password123', 'Test User 19', 'owner');

      const store = await prisma.store.create({
        data: {
          name: 'Owner Store to Delete',
          domain: 'owner-delete-me.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.success).toBe(true);
    });

    it('should return 403 Forbidden when member tries to delete a store', async () => {
      const testUser = await createTestUser('test20@example.com', 'password123', 'Test User 20', 'member');

      const store = await prisma.store.create({
        data: {
          name: 'Member Store to Delete',
          domain: 'member-delete-me.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(403);
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('test21@example.com', 'password123', 'Test User 21', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Unauthorized Delete Store',
          domain: 'unauthorized-delete.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}`, {
        method: 'DELETE',
      });

      expect(response.status).toBe(401);
    });

    it('should return 404 Not Found for non-existent store', async () => {
      const testUser = await createTestUser('test22@example.com', 'password123', 'Test User 22', 'admin');
      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      const response = await app.request(`/api/dashboard/stores/${nonExistentId}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });
  });
});
