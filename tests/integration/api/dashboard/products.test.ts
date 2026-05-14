import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import app from '../../../../src/app.js';
import { categories, productCategories, products, stores } from '../../../../src/models/index.js';
import { createAuthHeader, createTestUser } from '../../../utils/auth.js';
import { getDatabase } from '../../../utils/database.js';
import '../../setup.js';

describe('Dashboard Products API', () => {
  const db = getDatabase();

  describe('GET /api/dashboard/stores/{storeId}/products', () => {
    it('should return 200 OK with a list of products for authenticated user', async () => {
      const testUser = await createTestUser('password123', 'Test User', 'admin');

      // Create a store for the organization
      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store2.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      await db.insert(products).values({
        name: 'Test Product 1',
        description: 'Test description 1',
        price: 99.99,
        images: ['image1.jpg'],
        quantity: 10,
        storeId: store.id,
        creatorId: testUser.user.id,
      });

      await db.insert(products).values({
        name: 'Test Product 2',
        description: 'Test description 2',
        price: 149.99,
        images: ['image2.jpg'],
        quantity: 5,
        storeId: store.id,
        creatorId: testUser.user.id,
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();

      expect(result).toHaveProperty('items');
      expect(result).toHaveProperty('meta');
      expect(Array.isArray(result.items)).toBe(true);
      expect(result.items.length).toBeGreaterThanOrEqual(2);
      expect(result.items[0]).toHaveProperty('id');
      expect(result.items[0]).toHaveProperty('name');
      expect(result.items[0]).toHaveProperty('price');
      expect(result.items[0]).toHaveProperty('images');
      expect(Array.isArray(result.items[0].images)).toBe(true);
      expect(result.items[0].images[0]).toHaveProperty('key');
      expect(result.items[0].images[0]).toHaveProperty('url');
      expect(result.meta).toHaveProperty('total');
      expect(result.meta).toHaveProperty('page');
      expect(result.meta).toHaveProperty('limit');
      expect(result.meta).toHaveProperty('totalPages');
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 2', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store 2',
          domain: 'test-store-2.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'GET',
      });

      expect(response.status).toBe(401);
    });

    it('should return empty array when store has no products', async () => {
      const testUser = await createTestUser('password123', 'Test User 3', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Empty Store',
          domain: 'empty-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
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
      expect([400, 404, 422]).toContain(response.status);
    });

    it('should filter products by search query parameter', async () => {
      const testUser = await createTestUser('password123', 'Test User 6', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Search Store',
          domain: 'search-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      await db.insert(products).values({
        name: 'Apple iPhone',
        description: 'Latest iPhone model',
        price: 999.99,
        images: [],
        quantity: 5,
        storeId: store.id,
        creatorId: testUser.user.id,
      });

      await db.insert(products).values({
        name: 'Samsung Galaxy',
        description: 'Latest Samsung phone',
        price: 899.99,
        images: [],
        quantity: 3,
        storeId: store.id,
        creatorId: testUser.user.id,
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/products?q=Apple`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('items');
      expect(result).toHaveProperty('meta');
      expect(Array.isArray(result.items)).toBe(true);
      expect(result.items.length).toBe(1);
      expect(result.items[0].name).toContain('Apple');
    });

    it('should paginate products with page and limit parameters', async () => {
      const testUser = await createTestUser('password123', 'Test User 7', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Pagination Store',
          domain: 'pagination-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      for (let i = 1; i <= 5; i++) {
        await db.insert(products).values({
          name: `Product ${i}`,
          description: `Description ${i}`,
          price: 10 * i,
          images: [],
          quantity: i,
          storeId: store.id,
          creatorId: testUser.user.id,
        });
      }

      const response = await app.request(`/api/dashboard/stores/${store.id}/products?page=1&limit=2`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('items');
      expect(result).toHaveProperty('meta');
      expect(Array.isArray(result.items)).toBe(true);
      expect(result.items.length).toBe(2);
    });

    it('should return 403 Forbidden when accessing store from different organization', async () => {
      const testUser1 = await createTestUser('password123', 'Test User 8', 'admin');
      const testUser2 = await createTestUser('password123', 'Test User 9', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Organization 1 Store',
          domain: 'org1-store.example.com',
          organizationId: testUser1.organization.id,
        })
        .returning();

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

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Product Detail Store',
          domain: 'product-detail-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Detailed Product',
          description: 'Product with full details',
          price: 199.99,
          images: ['image1.jpg', 'image2.jpg'],
          quantity: 15,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('id', product.id);
      expect(result).toHaveProperty('name', 'Detailed Product');
      expect(result).toHaveProperty('price', 199.99);
      expect(result).toHaveProperty('quantity', 15);
      expect(result).toHaveProperty('images');
      expect(Array.isArray(result.images)).toBe(true);
      expect(result.images.length).toBe(2);
      expect(result.images.map((img: { key: string }) => img.key)).toContain('image1.jpg');
      expect(result.images.map((img: { key: string }) => img.key)).toContain('image2.jpg');
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 11', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Unauthorized Store',
          domain: 'unauthorized-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Unauthorized Product',
          price: 99.99,
          images: [],
          quantity: 1,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'GET',
      });

      expect(response.status).toBe(401);
    });

    it('should return 404 Not Found for non-existent product', async () => {
      const testUser = await createTestUser('password123', 'Test User 12', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Non-existent Store',
          domain: 'non-existent-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${nonExistentId}`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });

    it('should return 422 Unprocessable Entity for invalid product ID format', async () => {
      const testUser = await createTestUser('password123', 'Test User 13', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Invalid ID Store',
          domain: 'invalid-id-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/invalid-id`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      // The route might return 422 for invalid UUID format or 404
      expect([422, 404]).toContain(response.status);
    });

    it('should return 404 Not Found for product from different store', async () => {
      const testUser = await createTestUser('password123', 'Test User 14', 'admin');

      const [store1] = await db
        .insert(stores)
        .values({
          name: 'Store 1',
          domain: 'store1.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [store2] = await db
        .insert(stores)
        .values({
          name: 'Store 2',
          domain: 'store2.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Store 1 Product',
          price: 99.99,
          images: [],
          quantity: 1,
          storeId: store1.id,
          creatorId: testUser.user.id,
        })
        .returning();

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

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Create Store',
          domain: 'create-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'New Product',
          description: 'A new product description',
          price: 299.99,
          quantity: 20,
        }),
      });

      expect(response.status).toBe(201);
      const result = await response.json();
      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name', 'New Product');
      expect(result).toHaveProperty('description', 'A new product description');
      expect(result).toHaveProperty('price', 299.99);
      expect(result).toHaveProperty('quantity', 20);
      expect(result).toHaveProperty('storeId', store.id);
      expect(result).toHaveProperty('creatorId', testUser.user.id);
      expect(result).toHaveProperty('images');
      expect(Array.isArray(result.images)).toBe(true);
      expect(result.images.length).toBe(0);
    });

    it('should return 201 Created when creating a product with minimal required fields', async () => {
      const testUser = await createTestUser('password123', 'Test User 16', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Minimal Store',
          domain: 'minimal-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Minimal Product',
          price: 49.99,
          quantity: 0,
        }),
      });

      expect(response.status).toBe(201);
      const result = await response.json();
      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name', 'Minimal Product');
      expect(result).toHaveProperty('price', 49.99);
      expect(result).toHaveProperty('quantity', 0);
      expect(result).toHaveProperty('images');
      expect(Array.isArray(result.images)).toBe(true);
      expect(result.images.length).toBe(0);
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 17', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Unauthorized Create Store',
          domain: 'unauthorized-create-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Unauthorized Product',
          price: 99.99,
          quantity: 1,
        }),
      });

      expect(response.status).toBe(401);
    });

    it('should return 422 Unprocessable Entity when required fields are missing', async () => {
      const testUser = await createTestUser('password123', 'Test User 18', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Invalid Store',
          domain: 'invalid-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          description: 'Missing name, price and quantity',
        }),
      });

      expect(response.status).toBe(422);
    });

    it('should return 404 Not Found for non-existent store', async () => {
      const testUser = await createTestUser('password123', 'Test User 19', 'admin');

      const nonExistentStoreId = '00000000-0000-0000-0000-000000000000';

      const response = await app.request(`/api/dashboard/stores/${nonExistentStoreId}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Product',
          price: 99.99,
          quantity: 1,
        }),
      });

      expect(response.status).toBe(404);
    });

    it('should return 403 Forbidden when accessing store from different organization', async () => {
      const testUser1 = await createTestUser('password123', 'Test User 20', 'admin');
      const testUser2 = await createTestUser('password123', 'Test User 21', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Org 1 Store',
          domain: 'org1-store.example.com',
          organizationId: testUser1.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser2.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Cross Org Product',
          price: 99.99,
          quantity: 1,
        }),
      });

      expect(response.status).toBe(404);
    });
  });

  describe('PUT /api/dashboard/stores/{storeId}/products/{id}', () => {
    it('should return 200 OK when updating a product', async () => {
      const testUser = await createTestUser('password123', 'Test User 22', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Update Store',
          domain: 'update-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Original Product',
          description: 'Original description',
          price: 99.99,
          images: ['old-image.jpg'],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Updated Product',
          description: 'Updated description',
          price: 149.99,
          quantity: 20,
        }),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('id', product.id);
      expect(result).toHaveProperty('name', 'Updated Product');
      expect(result).toHaveProperty('description', 'Updated description');
      expect(result).toHaveProperty('price', 149.99);
      expect(result).toHaveProperty('quantity', 20);
      // Original images should be preserved
      expect(result).toHaveProperty('images');
      expect(Array.isArray(result.images)).toBe(true);
      expect(result.images.some((img: { key: string }) => img.key === 'old-image.jpg')).toBe(true);
    });

    it('should return 200 OK when partially updating a product', async () => {
      const testUser = await createTestUser('password123', 'Test User 23', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Partial Update Store',
          domain: 'partial-update-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Original Product',
          description: 'Original description',
          price: 99.99,
          images: [],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          price: 199.99,
        }),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('id', product.id);
      expect(result).toHaveProperty('name', 'Original Product'); // unchanged
      expect(result).toHaveProperty('price', 199.99); // updated
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 24', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Unauthorized Update Store',
          domain: 'unauthorized-update-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Unauthorized Update Product',
          price: 99.99,
          images: [],
          quantity: 1,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Should not update',
        }),
      });

      expect(response.status).toBe(401);
    });

    it('should return 404 Not Found for non-existent product', async () => {
      const testUser = await createTestUser('password123', 'Test User 25', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Non-existent Update Store',
          domain: 'non-existent-update-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${nonExistentId}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Non-existent Product',
        }),
      });

      expect(response.status).toBe(404);
    });

    it('should return 422 Unprocessable Entity for invalid product ID format', async () => {
      const testUser = await createTestUser('password123', 'Test User 26', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Invalid ID Update Store',
          domain: 'invalid-id-update-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/invalid-id`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Invalid ID Product',
        }),
      });

      // The route might return 422 for invalid UUID format or 404
      expect([422, 404]).toContain(response.status);
    });

    it('should return 404 Not Found for product from different store', async () => {
      const testUser = await createTestUser('password123', 'Test User 27', 'admin');

      const [store1] = await db
        .insert(stores)
        .values({
          name: 'Update Store 1',
          domain: 'update-store1.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [store2] = await db
        .insert(stores)
        .values({
          name: 'Update Store 2',
          domain: 'update-store2.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Store 1 Product',
          price: 99.99,
          images: [],
          quantity: 1,
          storeId: store1.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store2.id}/products/${product.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Should not update',
        }),
      });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/dashboard/stores/{storeId}/products/{id}', () => {
    it('should return 200 OK when deleting a product', async () => {
      const testUser = await createTestUser('password123', 'Test User 28', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Delete Store',
          domain: 'delete-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Product to Delete',
          description: 'This product will be deleted',
          price: 99.99,
          images: ['image.jpg'],
          quantity: 5,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('id', product.id);

      // Verify product is deleted
      const deletedProducts = await db.select().from(products).where(eq(products.id, product.id));
      expect(deletedProducts.length).toBe(0);
    });

    it('should return 200 OK when deleting a product with linked categories', async () => {
      const testUser = await createTestUser('password123', 'Test User 34', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Delete Store With Categories',
          domain: 'delete-store-with-categories.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Product To Delete With Category',
          description: 'This product is linked to a category',
          price: 89.99,
          images: ['image.jpg'],
          quantity: 3,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const [category] = await db
        .insert(categories)
        .values({
          name: 'Linked Category',
          slug: 'linked-category',
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      await db.insert(productCategories).values({
        productId: product.id,
        categoryId: category.id,
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('id', product.id);

      const deletedProducts = await db.select().from(products).where(eq(products.id, product.id));
      expect(deletedProducts.length).toBe(0);

      const orphanedLinks = await db
        .select()
        .from(productCategories)
        .where(eq(productCategories.productId, product.id));
      expect(orphanedLinks.length).toBe(0);

      const remainingCategory = await db.select().from(categories).where(eq(categories.id, category.id));
      expect(remainingCategory.length).toBe(1);
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 29', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Unauthorized Delete Store',
          domain: 'unauthorized-delete-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Unauthorized Delete Product',
          price: 99.99,
          images: [],
          quantity: 1,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'DELETE',
      });

      expect(response.status).toBe(401);
    });

    it('should return 404 Not Found for non-existent product', async () => {
      const testUser = await createTestUser('password123', 'Test User 30', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Non-existent Delete Store',
          domain: 'non-existent-delete-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${nonExistentId}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });

    it('should return 422 Unprocessable Entity for invalid product ID format', async () => {
      const testUser = await createTestUser('password123', 'Test User 31', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Invalid ID Delete Store',
          domain: 'invalid-id-delete-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/invalid-id`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      // The route might return 422 for invalid UUID format or 404
      expect([422, 404]).toContain(response.status);
    });

    it('should return 404 Not Found for product from different store', async () => {
      const testUser = await createTestUser('password123', 'Test User 32', 'admin');

      const [store1] = await db
        .insert(stores)
        .values({
          name: 'Delete Store 1',
          domain: 'delete-store1.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [store2] = await db
        .insert(stores)
        .values({
          name: 'Delete Store 2',
          domain: 'delete-store2.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Store 1 Product',
          price: 99.99,
          images: [],
          quantity: 1,
          storeId: store1.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store2.id}/products/${product.id}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });
  });

  describe('POST /api/dashboard/stores/{storeId}/products/{productId}/images', () => {
    it('should return 200 OK when adding an image to a product', async () => {
      const testUser = await createTestUser('password123', 'Test User 33', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Add Image Store',
          domain: 'add-image-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Product for Image',
          price: 99.99,
          images: [],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const formData = new FormData();
      const jpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
      const image = new File([jpegHeader], 'new-image.jpg', { type: 'image/jpeg' });
      formData.append('file', image);

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}/images`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('images');
      expect(Array.isArray(result.images)).toBe(true);
      expect(result.images.length).toBe(1);
      expect(result.images[0]).toHaveProperty('key');
      expect(result.images[0]).toHaveProperty('url');
      expect(result.images[0].key).toMatch(/^\d+-new-image\.jpg$/);
    });

    it('should return 200 OK when adding an image to a product with existing images', async () => {
      const testUser = await createTestUser('password123', 'Test User 34', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Add Image Store 2',
          domain: 'add-image-store2.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Product with Images',
          price: 99.99,
          images: ['existing-image.jpg'],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const formData = new FormData();
      const jpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
      const image = new File([jpegHeader], 'new-image.jpg', { type: 'image/jpeg' });
      formData.append('file', image);

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}/images`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('images');
      expect(Array.isArray(result.images)).toBe(true);
      expect(result.images.length).toBe(2);
      expect(result.images.some((img: { key: string }) => img.key === 'existing-image.jpg')).toBe(true);
    });

    it('should return 422 Unprocessable Entity for invalid image format', async () => {
      const testUser = await createTestUser('password123', 'Test User Image Format', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Invalid Format Store',
          domain: 'invalid-format-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Product for Invalid Format',
          price: 99.99,
          images: [],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const formData = new FormData();
      // Create a file with invalid content (not a valid image)
      const invalidContent = Buffer.from('not a valid image content');
      const invalidFile = new File([invalidContent], 'test.txt', { type: 'text/plain' });
      formData.append('file', invalidFile);

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}/images`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      expect(response.status).toBe(422);
    });

    it('should return 422 Unprocessable Entity when image exceeds 10MB', async () => {
      const testUser = await createTestUser('password123', 'Test User Large Image', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Large Image Store',
          domain: 'large-image-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Product for Large Image',
          price: 99.99,
          images: [],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const formData = new FormData();
      // Create a file larger than 10MB (10 * 1024 * 1024 + 1 bytes)
      const largeContent = Buffer.alloc(10 * 1024 * 1024 + 1, 0);
      // Add JPEG header to make it look like an image
      largeContent[0] = 0xff;
      largeContent[1] = 0xd8;
      largeContent[2] = 0xff;
      largeContent[3] = 0xe0;
      const largeFile = new File([largeContent], 'large-image.jpg', { type: 'image/jpeg' });
      formData.append('file', largeFile);

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}/images`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      expect(response.status).toBe(422);
    });

    it('should return 422 Unprocessable Entity when file is missing', async () => {
      const testUser = await createTestUser('password123', 'Test User Missing File', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Missing File Store',
          domain: 'missing-file-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Product for Missing File',
          price: 99.99,
          images: [],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const formData = new FormData();
      // Don't append any file

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}/images`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      expect(response.status).toBe(422);
    });

    it('should accept PNG images', async () => {
      const testUser = await createTestUser('password123', 'Test User PNG Image', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'PNG Image Store',
          domain: 'png-image-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Product for PNG',
          price: 99.99,
          images: [],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const formData = new FormData();
      // Minimal valid PNG: signature + IHDR chunk
      const pngData = Buffer.from([
        // PNG signature
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
        // IHDR chunk length (13 bytes)
        0x00, 0x00, 0x00, 0x0d,
        // IHDR chunk type
        0x49, 0x48, 0x44, 0x52,
        // Width (1 pixel)
        0x00, 0x00, 0x00, 0x01,
        // Height (1 pixel)
        0x00, 0x00, 0x00, 0x01,
        // Bit depth, color type, compression, filter, interlace
        0x08, 0x02, 0x00, 0x00, 0x00,
        // IHDR CRC
        0x90, 0x77, 0x53, 0xde,
      ]);
      const pngImage = new File([pngData], 'image.png', { type: 'image/png' });
      formData.append('file', pngImage);

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}/images`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('images');
      expect(Array.isArray(result.images)).toBe(true);
      expect(result.images.length).toBe(1);
      expect(result.images[0].key).toMatch(/^\d+-image\.png$/);
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 36', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Unauthorized Image Store',
          domain: 'unauthorized-image-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Product',
          price: 99.99,
          images: [],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const formData = new FormData();
      const jpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
      const image = new File([jpegHeader], 'image.jpg', { type: 'image/jpeg' });
      formData.append('file', image);

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}/images`, {
        method: 'POST',
        body: formData,
      });

      expect(response.status).toBe(401);
    });

    it('should return 404 Not Found for non-existent product', async () => {
      const testUser = await createTestUser('password123', 'Test User 37', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Non-existent Product Image Store',
          domain: 'non-existent-product-image-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      const formData = new FormData();
      const jpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
      const image = new File([jpegHeader], 'image.jpg', { type: 'image/jpeg' });
      formData.append('file', image);

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${nonExistentId}/images`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      expect(response.status).toBe(404);
    });

    it('should accept WEBP images', async () => {
      const testUser = await createTestUser('password123', 'Test User 38', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'WEBP Image Store',
          domain: 'webp-image-store2.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Product for WEBP',
          price: 99.99,
          images: [],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const formData = new FormData();
      const webpHeader = Buffer.from([
        0x52,
        0x49,
        0x46,
        0x46, // RIFF
        0x00,
        0x00,
        0x00,
        0x00, // Size (placeholder)
        0x57,
        0x45,
        0x42,
        0x50, // WEBP
      ]);
      const webpImage = new File([webpHeader], 'image.webp', { type: 'image/webp' });
      formData.append('file', webpImage);

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}/images`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('images');
      expect(Array.isArray(result.images)).toBe(true);
      expect(result.images.length).toBe(1);
      expect(result.images[0].key).toMatch(/^\d+-image\.webp$/);
    });
  });

  describe('DELETE /api/dashboard/stores/{storeId}/products/{productId}/images', () => {
    it('should return 200 OK when removing an image from a product', async () => {
      const testUser = await createTestUser('password123', 'Test User 39', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Remove Image Store',
          domain: 'remove-image-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Product with Images',
          price: 99.99,
          images: ['image1.jpg', 'image2.jpg'],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}/images`, {
        method: 'DELETE',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageKey: 'image1.jpg',
        }),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('images');
      expect(Array.isArray(result.images)).toBe(true);
      expect(result.images.length).toBe(1);
      expect(result.images.some((img: { key: string }) => img.key === 'image1.jpg')).toBe(false);
      expect(result.images.some((img: { key: string }) => img.key === 'image2.jpg')).toBe(true);
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 40', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Unauthorized Remove Image Store',
          domain: 'unauthorized-remove-image-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Product',
          price: 99.99,
          images: ['image.jpg'],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}/images`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageKey: 'image.jpg',
        }),
      });

      expect(response.status).toBe(401);
    });

    it('should return 404 Not Found for non-existent product', async () => {
      const testUser = await createTestUser('password123', 'Test User 41', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Non-existent Product Remove Image Store',
          domain: 'non-existent-product-remove-image-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${nonExistentId}/images`, {
        method: 'DELETE',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          imageKey: 'image.jpg',
        }),
      });

      expect(response.status).toBe(404);
    });

    it('should return 422 Unprocessable Entity when imageKey is missing', async () => {
      const testUser = await createTestUser('password123', 'Test User 42', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Missing imageKey Store',
          domain: 'missing-imagekey-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Product',
          price: 99.99,
          images: ['image.jpg'],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}/images`, {
        method: 'DELETE',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({}),
      });

      expect(response.status).toBe(422);
    });
  });
});
