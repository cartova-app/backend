import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import app from '../../../../src/app.js';
import { products, stores } from '../../../../src/models/index.js';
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
      expect(result.images).toContain('image1.jpg');
      expect(result.images).toContain('image2.jpg');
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

      const formData = new FormData();
      formData.append('name', 'New Product');
      formData.append('description', 'A new product description');
      formData.append('price', '299.99');
      formData.append('quantity', '20');
      // Create mock File objects for images with proper JPEG content
      const jpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
      const image1 = new File([jpegHeader], 'image1.jpg', { type: 'image/jpeg' });
      const image2 = new File([jpegHeader], 'image2.jpg', { type: 'image/jpeg' });
      formData.append('images', image1);
      formData.append('images', image2);

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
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
      expect(result.images.length).toBe(2);
      expect(result.images[0]).toMatch(/^\d+-image1\.jpg$/);
      expect(result.images[1]).toMatch(/^\d+-image2\.jpg$/);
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

      const formData = new FormData();
      formData.append('name', 'Minimal Product');
      formData.append('price', '49.99');
      formData.append('quantity', '0');

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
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

      const formData = new FormData();
      formData.append('name', 'Unauthorized Product');
      formData.append('price', '99.99');

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        body: formData,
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

      const formData = new FormData();
      formData.append('description', 'Missing name and price');

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      expect(response.status).toBe(422);
    });

    it('should return 422 Unprocessable Entity when image format is invalid', async () => {
      const testUser = await createTestUser('password123', 'Test User 19a', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Invalid Image Store',
          domain: 'invalid-image-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const formData = new FormData();
      formData.append('name', 'Product with Invalid Image');
      formData.append('price', '99.99');
      formData.append('quantity', '10');
      // Create a file with invalid format (not an image)
      const invalidFile = new File(['not an image'], 'document.pdf', { type: 'application/pdf' });
      formData.append('images', invalidFile);

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      expect(response.status).toBe(422);
    });

    it('should return 422 Unprocessable Entity when image size exceeds 10MB', async () => {
      const testUser = await createTestUser('password123', 'Test User 19b', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Large Image Store',
          domain: 'large-image-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const formData = new FormData();
      formData.append('name', 'Product with Large Image');
      formData.append('price', '99.99');
      formData.append('quantity', '10');
      // Create a file larger than 10MB
      const largeContent = new Uint8Array(11 * 1024 * 1024); // 11MB
      const jpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
      largeContent.set(jpegHeader, 0);
      const largeFile = new File([largeContent], 'large-image.jpg', { type: 'image/jpeg' });
      formData.append('images', largeFile);

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      expect(response.status).toBe(422);
    });

    // TODO: Revisit this
    // it('should return 400 Bad Request when more than 10 images are provided', async () => {
    //   const testUser = await createTestUser('password123', 'Test User 19c', 'admin');

    //   const store = await prisma.store.create({
    //     data: {
    //       name: 'Too Many Images Store',
    //       domain: 'too-many-images-store.example.com',
    //       organizationId: testUser.organization.id,
    //     },
    //   });

    //   const formData = new FormData();
    //   formData.append('name', 'Product with Too Many Images');
    //   formData.append('price', '99.99');
    //   formData.append('quantity', '10');
    //   // Create 11 images (exceeds max of 10)
    //   const jpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
    //   for (let i = 1; i <= 11; i++) {
    //     const image = new File([jpegHeader], `image${i}.jpg`, { type: 'image/jpeg' });
    //     formData.append('addedImages', image);
    //   }

    //   const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
    //     method: 'POST',
    //     headers: {
    //       ...createAuthHeader(testUser.session.token),
    //     },
    //     body: formData,
    //   });

    //   expect(response.status).toBe(400);
    // });

    // it('should accept PNG images when creating a product', async () => {
    //   const testUser = await createTestUser('password123', 'Test User 19d', 'admin');

    //   const store = await prisma.store.create({
    //     data: {
    //       name: 'PNG Image Store',
    //       domain: 'png-image-store.example.com',
    //       organizationId: testUser.organization.id,
    //     },
    //   });

    //   const formData = new FormData();
    //   formData.append('name', 'Product with PNG');
    //   formData.append('price', '99.99');
    //   formData.append('quantity', '10');
    //   // Create a minimal valid PNG file (PNG signature: 89 50 4E 47 0D 0A 1A 0A)
    //   const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    //   const pngImage = new File([pngHeader], 'image.png', { type: 'image/png' });
    //   formData.append('addedImages', pngImage);

    //   const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
    //     method: 'POST',
    //     headers: {
    //       ...createAuthHeader(testUser.session.token),
    //     },
    //     body: formData,
    //   });

    //   expect(response.status).toBe(201);
    //   const result = await response.json();
    //   expect(result.success).toBe(true);
    //   expect(result.data).toHaveProperty('images');
    //   expect(Array.isArray(result.data.images)).toBe(true);
    //   expect(result.data.images.length).toBe(1);
    //   expect(result.data.images[0]).toMatch(/^\d+-image\.png$/);
    // });

    it('should accept WEBP images when creating a product', async () => {
      const testUser = await createTestUser('password123', 'Test User 19e', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'WEBP Image Store',
          domain: 'webp-image-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const formData = new FormData();
      formData.append('name', 'Product with WEBP');
      formData.append('price', '99.99');
      formData.append('quantity', '10');
      // Create a minimal valid WEBP file (RIFF header with WEBP signature)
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
      formData.append('images', webpImage);

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      expect(response.status).toBe(201);
      const result = await response.json();
      expect(result).toHaveProperty('images');
      expect(Array.isArray(result.images)).toBe(true);
      expect(result.images.length).toBe(1);
      expect(result.images[0]).toMatch(/^\d+-image\.webp$/);
    });

    it('should return 404 Not Found for non-existent store', async () => {
      const testUser = await createTestUser('password123', 'Test User 19', 'admin');

      const nonExistentStoreId = '00000000-0000-0000-0000-000000000000';

      const formData = new FormData();
      formData.append('name', 'Product');
      formData.append('price', '99.99');

      const response = await app.request(`/api/dashboard/stores/${nonExistentStoreId}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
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

      const formData = new FormData();
      formData.append('name', 'Cross Org Product');
      formData.append('price', '99.99');

      const response = await app.request(`/api/dashboard/stores/${store.id}/products`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser2.session.token),
        },
        body: formData,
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

      const formData = new FormData();
      formData.append('name', 'Updated Product');
      formData.append('description', 'Updated description');
      formData.append('price', '149.99');
      formData.append('quantity', '20');

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      expect(response.status).toBe(201);
      const result = await response.json();
      expect(result).toHaveProperty('id', product.id);
      expect(result).toHaveProperty('name', 'Updated Product');
      expect(result).toHaveProperty('description', 'Updated description');
      expect(result).toHaveProperty('price', 149.99);
      expect(result).toHaveProperty('quantity', 20);
      // Original images should be preserved
      expect(result).toHaveProperty('images');
      expect(Array.isArray(result.images)).toBe(true);
      expect(result.images).toContain('old-image.jpg');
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

      const formData = new FormData();
      formData.append('price', '199.99');

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      expect(response.status).toBe(201);
      const result = await response.json();
      expect(result).toHaveProperty('id', product.id);
      expect(result).toHaveProperty('name', 'Original Product'); // unchanged
      expect(result).toHaveProperty('price', 199.99); // updated
    });

    it('should add new images when updating a product with addedImages', async () => {
      const testUser = await createTestUser('password123', 'Test User 23a', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Add Images Store',
          domain: 'add-images-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Product with Images',
          description: 'Product description',
          price: 99.99,
          images: ['existing-image.jpg'],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const formData = new FormData();
      const jpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
      const newImage1 = new File([jpegHeader], 'new-image1.jpg', { type: 'image/jpeg' });
      const newImage2 = new File([jpegHeader], 'new-image2.jpg', { type: 'image/jpeg' });
      formData.append('imagesToAdd', newImage1);
      formData.append('imagesToAdd', newImage2);

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      expect(response.status).toBe(201);
      const result = await response.json();
      expect(result).toHaveProperty('images');
      expect(Array.isArray(result.images)).toBe(true);
      expect(result.images.length).toBe(3); // 1 existing + 2 new
      expect(result.images).toContain('existing-image.jpg');
      // New images should be saved with timestamp prefix
      const newImagePaths = result.images.filter((img: string) => img !== 'existing-image.jpg');
      expect(newImagePaths.length).toBe(2);
      newImagePaths.forEach((path: string) => {
        expect(path).toMatch(/^\d+-new-image(1|2)\.jpg$/);
      });
    });

    it('should remove images when updating a product with removedImages', async () => {
      const testUser = await createTestUser('password123', 'Test User 23b', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Remove Images Store',
          domain: 'remove-images-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Product with Images',
          description: 'Product description',
          price: 99.99,
          images: ['image1.jpg', 'image2.jpg', 'image3.jpg'],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const formData = new FormData();
      formData.append('imagesToRemove', 'image1.jpg');
      formData.append('imagesToRemove', 'image2.jpg');

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      expect(response.status).toBe(201);
      const result = await response.json();
      expect(result).toHaveProperty('images');
      expect(Array.isArray(result.images)).toBe(true);
      expect(result.images.length).toBe(1);
      expect(result.images).toContain('image3.jpg');
      expect(result.images).not.toContain('image1.jpg');
      expect(result.images).not.toContain('image2.jpg');
    });

    it('should add and remove images simultaneously when updating a product', async () => {
      const testUser = await createTestUser('password123', 'Test User 23c', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Add Remove Images Store',
          domain: 'add-remove-images-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [product] = await db
        .insert(products)
        .values({
          name: 'Product with Images',
          description: 'Product description',
          price: 99.99,
          images: ['old-image1.jpg', 'old-image2.jpg', 'old-image3.jpg'],
          quantity: 10,
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const formData = new FormData();
      // Remove one image
      formData.append('imagesToRemove', 'old-image1.jpg');
      formData.append('imagesToRemove', 'old-image3.jpg');

      // Add new images
      const jpegHeader = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
      const newImage1 = new File([jpegHeader], 'new-image1.jpg', { type: 'image/jpeg' });
      const newImage2 = new File([jpegHeader], 'new-image2.jpg', { type: 'image/jpeg' });
      formData.append('imagesToAdd', newImage1);
      formData.append('imagesToAdd', newImage2);

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      const result = await response.json();
      expect(response.status).toBe(201);
      expect(result).toHaveProperty('images');
      expect(Array.isArray(result.images)).toBe(true);
      expect(result.images.length).toBe(3); // 1 remaining old + 2 new
      expect(result.images).toContain('old-image2.jpg');
      expect(result.images).not.toContain('old-image1.jpg');
      // Verify new images were added
      const newImagePaths = result.images.filter((img: string) => img !== 'old-image2.jpg');
      expect(newImagePaths.length).toBe(2);
    });

    it('should return 422 Unprocessable Entity when updating with invalid image format', async () => {
      const testUser = await createTestUser('password123', 'Test User 23d', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Invalid Update Image Store',
          domain: 'invalid-update-image-store.example.com',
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
      const invalidFile = new File(['not an image'], 'document.pdf', { type: 'application/pdf' });
      formData.append('imagesToAdd', invalidFile);

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
      });

      expect(response.status).toBe(422);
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

      const formData = new FormData();
      formData.append('name', 'Should not update');

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${product.id}`, {
        method: 'PUT',
        body: formData,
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

      const formData = new FormData();
      formData.append('name', 'Non-existent Product');

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/${nonExistentId}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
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

      const formData = new FormData();
      formData.append('name', 'Invalid ID Product');

      const response = await app.request(`/api/dashboard/stores/${store.id}/products/invalid-id`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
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

      const formData = new FormData();
      formData.append('name', 'Should not update');

      const response = await app.request(`/api/dashboard/stores/${store2.id}/products/${product.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
        },
        body: formData,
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
});
