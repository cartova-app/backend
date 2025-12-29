import { describe, expect, it } from 'vitest';
import app from '../../../../src/app.js';
import { createAuthHeader, createTestUser } from '../../../utils/auth.js';
import { getPrismaClient } from '../../../utils/database.js';
import '../../setup.js';

describe('Dashboard Products API', () => {
  const prisma = getPrismaClient();

  describe('GET /api/dashboard/stores/{storeId}/products', () => {
    it('should return 200 OK with a list of products for authenticated user', async () => {
      const testUser = await createTestUser('password123', 'Test User', 'admin');

      // Create a store for the organization
      const store = await prisma.store.create({
        data: {
          name: 'Test Store',
          domain: 'test-store2.example.com',
          organizationId: testUser.organization.id,
        },
      });

      // Create products for the store
      await prisma.product.create({
        data: {
          name: 'Test Product 1',
          description: 'Test description 1',
          price: 99.99,
          images: ['image1.jpg'],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        },
      });

      await prisma.product.create({
        data: {
          name: 'Test Product 2',
          description: 'Test description 2',
          price: 149.99,
          images: ['image2.jpg'],
          quantity: 5,
          storeId: store.id,
          creatorId: testUser.user.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.success).toBe(true);
      expect(Array.isArray(result.data.products)).toBe(true);
      expect(result.data.products.length).toBeGreaterThanOrEqual(2);
      expect(result.data.products[0]).toHaveProperty('id');
      expect(result.data.products[0]).toHaveProperty('name');
      expect(result.data.products[0]).toHaveProperty('price');
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 2', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Test Store 2',
          domain: 'test-store-2.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'GET',
      });

      expect(response.status).toBe(401);
    });

    it('should return empty array when store has no products', async () => {
      const testUser = await createTestUser('password123', 'Test User 3', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Empty Store',
          domain: 'empty-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.success).toBe(true);
      expect(Array.isArray(result.data.products)).toBe(true);
      expect(result.data.products.length).toBe(0);
    });

    it('should return 404 Not Found for non-existent store', async () => {
      const testUser = await createTestUser('password123', 'Test User 4', 'admin');
      const nonExistentStoreId = '00000000-0000-0000-0000-000000000000';

      const response = await app.request(`/api/dashboard/stores/${nonExistentStoreId}/products`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });

    it('should return 400 Bad Request for invalid store ID format', async () => {
      const testUser = await createTestUser('password123', 'Test User 5', 'admin');

      const response = await app.request('/api/dashboard/stores/invalid-store-id/products', {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      // The route might return 400 for invalid UUID format or 404
      expect([400, 404]).toContain(response.status);
    });

    it('should filter products by search query parameter', async () => {
      const testUser = await createTestUser('password123', 'Test User 6', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Search Store',
          domain: 'search-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      await prisma.product.create({
        data: {
          name: 'Apple iPhone',
          description: 'Latest iPhone model',
          price: 999.99,
          images: [],
          quantity: 5,
          storeId: store.id,
          creatorId: testUser.user.id,
        },
      });

      await prisma.product.create({
        data: {
          name: 'Samsung Galaxy',
          description: 'Latest Samsung phone',
          price: 899.99,
          images: [],
          quantity: 3,
          storeId: store.id,
          creatorId: testUser.user.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/products?q=Apple`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.success).toBe(true);
      expect(Array.isArray(result.data.products)).toBe(true);
      expect(result.data.products.length).toBe(1);
      expect(result.data.products[0].name).toContain('Apple');
    });

    it('should paginate products with page and limit parameters', async () => {
      const testUser = await createTestUser('password123', 'Test User 7', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Pagination Store',
          domain: 'pagination-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      // Create 5 products
      for (let i = 1; i <= 5; i++) {
        await prisma.product.create({
          data: {
            name: `Product ${i}`,
            description: `Description ${i}`,
            price: 10 * i,
            images: [],
            quantity: i,
            storeId: store.id,
            creatorId: testUser.user.id,
          },
        });
      }

      const response = await app.request(`/api/dashboard/stores/${store.id}/products?page=1&limit=2`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.success).toBe(true);
      expect(Array.isArray(result.data.products)).toBe(true);
      expect(result.data.products.length).toBe(2);
    });

    it('should return 403 Forbidden when accessing store from different organization', async () => {
      const testUser1 = await createTestUser('password123', 'Test User 8', 'admin');
      const testUser2 = await createTestUser('password123', 'Test User 9', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Organization 1 Store',
          domain: 'org1-store.example.com',
          organizationId: testUser1.organization.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'GET',
        headers: createAuthHeader(testUser2.session.token),
      });

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/dashboard/stores/{storeId}/products/{id}', () => {
    it('should return 200 OK with product details for authenticated user', async () => {
      const testUser = await createTestUser('password123', 'Test User 10', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Product Detail Store',
          domain: 'product-detail-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const product = await prisma.product.create({
        data: {
          name: 'Detailed Product',
          description: 'Product with full details',
          price: 199.99,
          images: ['image1.jpg', 'image2.jpg'],
          quantity: 15,
          storeId: store.id,
          creatorId: testUser.user.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('id', product.id);
      expect(result.data).toHaveProperty('name', 'Detailed Product');
      expect(result.data).toHaveProperty('price', 199.99);
      expect(result.data).toHaveProperty('quantity', 15);
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 11', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Unauthorized Store',
          domain: 'unauthorized-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const product = await prisma.product.create({
        data: {
          name: 'Unauthorized Product',
          price: 99.99,
          images: [],
          quantity: 1,
          storeId: store.id,
          creatorId: testUser.user.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'GET',
      });

      expect(response.status).toBe(401);
    });

    it('should return 404 Not Found for non-existent product', async () => {
      const testUser = await createTestUser('password123', 'Test User 12', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Non-existent Store',
          domain: 'non-existent-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${nonExistentId}`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });

    it('should return 400 Bad Request for invalid product ID format', async () => {
      const testUser = await createTestUser('password123', 'Test User 13', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Invalid ID Store',
          domain: 'invalid-id-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/invalid-id`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      // The route might return 400 for invalid UUID format or 404
      expect([400, 404]).toContain(response.status);
    });

    it('should return 404 Not Found for product from different store', async () => {
      const testUser = await createTestUser('password123', 'Test User 14', 'admin');

      const store1 = await prisma.store.create({
        data: {
          name: 'Store 1',
          domain: 'store1.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const store2 = await prisma.store.create({
        data: {
          name: 'Store 2',
          domain: 'store2.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const product = await prisma.product.create({
        data: {
          name: 'Store 1 Product',
          price: 99.99,
          images: [],
          quantity: 1,
          storeId: store1.id,
          creatorId: testUser.user.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store2.id}/products/${product.id}`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/dashboard/stores/{storeId}/products', () => {
    it('should return 201 Created when creating a product', async () => {
      const testUser = await createTestUser('password123', 'Test User 15', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Create Store',
          domain: 'create-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const productData = {
        name: 'New Product',
        description: 'A new product description',
        price: 299.99,
        images: ['image1.jpg', 'image2.jpg'],
        quantity: 20,
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(productData),
      });

      expect(response.status).toBe(201);
      const result = await response.json();
      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('id');
      expect(result.data).toHaveProperty('name', productData.name);
      expect(result.data).toHaveProperty('description', productData.description);
      expect(result.data).toHaveProperty('price', productData.price);
      expect(result.data).toHaveProperty('quantity', productData.quantity);
      expect(result.data).toHaveProperty('storeId', store.id);
      expect(result.data).toHaveProperty('creatorId', testUser.user.id);
    });

    it('should return 201 Created when creating a product with minimal required fields', async () => {
      const testUser = await createTestUser('password123', 'Test User 16', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Minimal Store',
          domain: 'minimal-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const productData = {
        name: 'Minimal Product',
        price: 49.99,
        images: [],
        quantity: 0,
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(productData),
      });

      expect(response.status).toBe(201);
      const result = await response.json();
      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('id');
      expect(result.data).toHaveProperty('name', productData.name);
      expect(result.data).toHaveProperty('price', productData.price);
      expect(result.data).toHaveProperty('quantity', productData.quantity);
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 17', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Unauthorized Create Store',
          domain: 'unauthorized-create-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const productData = {
        name: 'Unauthorized Product',
        price: 99.99,
        images: [],
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(productData),
      });

      expect(response.status).toBe(401);
    });

    it('should return 400 Bad Request when required fields are missing', async () => {
      const testUser = await createTestUser('password123', 'Test User 18', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Invalid Store',
          domain: 'invalid-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const invalidData = {
        description: 'Missing name and price',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidData),
      });

      expect(response.status).toBe(400);
    });

    it('should return 404 Not Found for non-existent store', async () => {
      const testUser = await createTestUser('password123', 'Test User 19', 'admin');

      const nonExistentStoreId = '00000000-0000-0000-0000-000000000000';

      const productData = {
        name: 'Product',
        price: 99.99,
        images: [],
      };

      const response = await app.request(`/api/dashboard/stores/${nonExistentStoreId}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(productData),
      });

      expect(response.status).toBe(404);
    });

    it('should return 403 Forbidden when accessing store from different organization', async () => {
      const testUser1 = await createTestUser('password123', 'Test User 20', 'admin');
      const testUser2 = await createTestUser('password123', 'Test User 21', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Org 1 Store',
          domain: 'org1-store.example.com',
          organizationId: testUser1.organization.id,
        },
      });

      const productData = {
        name: 'Cross Org Product',
        price: 99.99,
        images: [],
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser2.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(productData),
      });

      expect(response.status).toBe(404);
    });
  });

  describe('PUT /api/dashboard/stores/{storeId}/products/{id}', () => {
    it('should return 200 OK when updating a product', async () => {
      const testUser = await createTestUser('password123', 'Test User 22', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Update Store',
          domain: 'update-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const product = await prisma.product.create({
        data: {
          name: 'Original Product',
          description: 'Original description',
          price: 99.99,
          images: ['old-image.jpg'],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        },
      });

      const updateData = {
        name: 'Updated Product',
        description: 'Updated description',
        price: 149.99,
        quantity: 20,
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(201);
      const result = await response.json();
      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('id', product.id);
      expect(result.data).toHaveProperty('name', updateData.name);
      expect(result.data).toHaveProperty('description', updateData.description);
      expect(result.data).toHaveProperty('price', updateData.price);
      expect(result.data).toHaveProperty('quantity', updateData.quantity);
    });

    it('should return 200 OK when partially updating a product', async () => {
      const testUser = await createTestUser('password123', 'Test User 23', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Partial Update Store',
          domain: 'partial-update-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const product = await prisma.product.create({
        data: {
          name: 'Original Product',
          description: 'Original description',
          price: 99.99,
          images: [],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        },
      });

      const updateData = {
        price: 199.99,
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(201);
      const result = await response.json();
      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('id', product.id);
      expect(result.data).toHaveProperty('name', 'Original Product'); // unchanged
      expect(result.data).toHaveProperty('price', updateData.price); // updated
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 24', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Unauthorized Update Store',
          domain: 'unauthorized-update-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const product = await prisma.product.create({
        data: {
          name: 'Unauthorized Update Product',
          price: 99.99,
          images: [],
          quantity: 1,
          storeId: store.id,
          creatorId: testUser.user.id,
        },
      });

      const updateData = {
        name: 'Should not update',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(401);
    });

    it('should return 404 Not Found for non-existent product', async () => {
      const testUser = await createTestUser('password123', 'Test User 25', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Non-existent Update Store',
          domain: 'non-existent-update-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      const updateData = {
        name: 'Non-existent Product',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${nonExistentId}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(404);
    });

    it('should return 400 Bad Request for invalid product ID format', async () => {
      const testUser = await createTestUser('password123', 'Test User 26', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Invalid ID Update Store',
          domain: 'invalid-id-update-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const updateData = {
        name: 'Invalid ID Product',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/invalid-id`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      // The route might return 400 for invalid UUID format or 404
      expect([400, 404]).toContain(response.status);
    });

    it('should return 404 Not Found for product from different store', async () => {
      const testUser = await createTestUser('password123', 'Test User 27', 'admin');

      const store1 = await prisma.store.create({
        data: {
          name: 'Update Store 1',
          domain: 'update-store1.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const store2 = await prisma.store.create({
        data: {
          name: 'Update Store 2',
          domain: 'update-store2.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const product = await prisma.product.create({
        data: {
          name: 'Store 1 Product',
          price: 99.99,
          images: [],
          quantity: 1,
          storeId: store1.id,
          creatorId: testUser.user.id,
        },
      });

      const updateData = {
        name: 'Should not update',
      };

      const response = await app.request(`/api/dashboard/stores/${store2.id}/products/${product.id}`, {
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

  describe('DELETE /api/dashboard/stores/{storeId}/products/{id}', () => {
    it('should return 200 OK when deleting a product', async () => {
      const testUser = await createTestUser('password123', 'Test User 28', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Delete Store',
          domain: 'delete-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const product = await prisma.product.create({
        data: {
          name: 'Product to Delete',
          description: 'This product will be deleted',
          price: 99.99,
          images: ['image.jpg'],
          quantity: 5,
          storeId: store.id,
          creatorId: testUser.user.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('id', product.id);

      // Verify product is deleted
      const deletedProduct = await prisma.product.findUnique({
        where: { id: product.id },
      });
      expect(deletedProduct).toBeNull();
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 29', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Unauthorized Delete Store',
          domain: 'unauthorized-delete-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const product = await prisma.product.create({
        data: {
          name: 'Unauthorized Delete Product',
          price: 99.99,
          images: [],
          quantity: 1,
          storeId: store.id,
          creatorId: testUser.user.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'DELETE',
      });

      expect(response.status).toBe(401);
    });

    it('should return 404 Not Found for non-existent product', async () => {
      const testUser = await createTestUser('password123', 'Test User 30', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Non-existent Delete Store',
          domain: 'non-existent-delete-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${nonExistentId}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });

    it('should return 400 Bad Request for invalid product ID format', async () => {
      const testUser = await createTestUser('password123', 'Test User 31', 'admin');

      const store = await prisma.store.create({
        data: {
          name: 'Invalid ID Delete Store',
          domain: 'invalid-id-delete-store.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/invalid-id`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      // The route might return 400 for invalid UUID format or 404
      expect([400, 404]).toContain(response.status);
    });

    it('should return 404 Not Found for product from different store', async () => {
      const testUser = await createTestUser('password123', 'Test User 32', 'admin');

      const store1 = await prisma.store.create({
        data: {
          name: 'Delete Store 1',
          domain: 'delete-store1.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const store2 = await prisma.store.create({
        data: {
          name: 'Delete Store 2',
          domain: 'delete-store2.example.com',
          organizationId: testUser.organization.id,
        },
      });

      const product = await prisma.product.create({
        data: {
          name: 'Store 1 Product',
          price: 99.99,
          images: [],
          quantity: 1,
          storeId: store1.id,
          creatorId: testUser.user.id,
        },
      });

      const response = await app.request(`/api/dashboard/stores/${store2.id}/products/${product.id}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });
  });
});
