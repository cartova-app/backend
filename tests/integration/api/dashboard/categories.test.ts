import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import app from '../../../../src/app.js';
import { categories, stores } from '../../../../src/models/index.js';
import { createAuthHeader, createTestUser } from '../../../utils/auth.js';
import { getDatabase } from '../../../utils/database.js';
import '../../setup.js';

describe('Dashboard Categories API', () => {
  const db = getDatabase();

  describe('GET /api/dashboard/stores/{storeId}/categories', () => {
    it('should return 200 OK with a list of categories for authenticated user', async () => {
      const testUser = await createTestUser('password123', 'Test User', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat1.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      await db.insert(categories).values({
        name: 'Electronics',
        slug: 'electronics',
        description: 'Electronic devices and accessories',
        storeId: store.id,
        creatorId: testUser.user.id,
      });

      await db.insert(categories).values({
        name: 'Clothing',
        slug: 'clothing',
        description: 'Fashion and apparel',
        storeId: store.id,
        creatorId: testUser.user.id,
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories`, {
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
      expect(result.items[0]).toHaveProperty('slug');
      expect(result.items[0]).toHaveProperty('description');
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
          domain: 'test-store-cat2.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories`, {
        method: 'GET',
      });

      expect(response.status).toBe(401);
    });

    it('should return empty array when store has no categories', async () => {
      const testUser = await createTestUser('password123', 'Test User 3', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Empty Store',
          domain: 'empty-store-cat.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('items');
      expect(Array.isArray(result.items)).toBe(true);
      expect(result.items.length).toBe(0);
    });

    it('should support pagination with page and limit parameters', async () => {
      const testUser = await createTestUser('password123', 'Test User 4', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Pagination Store',
          domain: 'pagination-store-cat.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      // Create 15 categories for pagination testing
      for (let i = 1; i <= 15; i++) {
        await db.insert(categories).values({
          name: `Category ${i}`,
          slug: `category-${i}`,
          description: `Description for category ${i}`,
          storeId: store.id,
          creatorId: testUser.user.id,
        });
      }

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories?page=2&limit=5`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.items.length).toBe(5);
      expect(result.meta.page).toBe(2);
      expect(result.meta.limit).toBe(5);
      expect(result.meta.total).toBeGreaterThanOrEqual(15);
      expect(result.meta.totalPages).toBe(3);
    });

    it('should support search with q parameter', async () => {
      const testUser = await createTestUser('password123', 'Test User 5', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Search Store',
          domain: 'search-store-cat.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      await db.insert(categories).values({
        name: 'Smartphones',
        slug: 'smartphones',
        description: 'Mobile phones and accessories',
        storeId: store.id,
        creatorId: testUser.user.id,
      });

      await db.insert(categories).values({
        name: 'Books',
        slug: 'books',
        description: 'Fiction and non-fiction books',
        storeId: store.id,
        creatorId: testUser.user.id,
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories?q=Smartphones`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.items.length).toBeGreaterThan(0);
      expect(result.items.some((cat: { name: string }) => cat.name.includes('Smartphones'))).toBe(true);
    });

    it('should support sorting with sort and sortBy parameters', async () => {
      const testUser = await createTestUser('password123', 'Test User 6', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Sort Store',
          domain: 'sort-store-cat.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      await db.insert(categories).values({
        name: 'Zebra Category',
        slug: 'zebra-category',
        description: 'Last alphabetically',
        storeId: store.id,
        creatorId: testUser.user.id,
      });

      await db.insert(categories).values({
        name: 'Alpha Category',
        slug: 'alpha-category',
        description: 'First alphabetically',
        storeId: store.id,
        creatorId: testUser.user.id,
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories?sortBy=name&sort=asc`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result.items.length).toBeGreaterThan(0);
      expect(result.items[0].name).toBe('Alpha Category');
    });
  });

  describe('GET /api/dashboard/stores/{storeId}/categories/{categoryId}', () => {
    it('should return 200 OK with category details for authenticated user', async () => {
      const testUser = await createTestUser('password123', 'Test User 7', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat7.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [category] = await db
        .insert(categories)
        .values({
          name: 'Gaming',
          slug: 'gaming',
          description: 'Gaming consoles and accessories',
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/${category.id}`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('id', category.id);
      expect(result).toHaveProperty('name', 'Gaming');
      expect(result).toHaveProperty('slug', 'gaming');
      expect(result).toHaveProperty('description', 'Gaming consoles and accessories');
    });

    it('should return 404 Not Found when category does not exist', async () => {
      const testUser = await createTestUser('password123', 'Test User 8', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat8.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/${nonExistentId}`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 9', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat9.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [category] = await db
        .insert(categories)
        .values({
          name: 'Sports',
          slug: 'sports',
          description: 'Sports equipment',
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/${category.id}`, {
        method: 'GET',
      });

      expect(response.status).toBe(401);
    });
  });

  describe('POST /api/dashboard/stores/{storeId}/categories', () => {
    it('should return 201 Created when category is created successfully', async () => {
      const testUser = await createTestUser('password123', 'Test User 10', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat10.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const categoryData = {
        name: 'Home & Garden',
        description: 'Home improvement and gardening supplies',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(categoryData),
      });

      expect(response.status).toBe(201);
      const result = await response.json();
      expect(result).toHaveProperty('id');
      expect(result).toHaveProperty('name', categoryData.name);
      expect(result).toHaveProperty('slug', 'home-garden');
      expect(result).toHaveProperty('description', categoryData.description);
      expect(result).toHaveProperty('storeId', store.id);
      expect(result).toHaveProperty('creatorId', testUser.user.id);
    });

    it('should auto-generate slug from name', async () => {
      const testUser = await createTestUser('password123', 'Test User 11', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat11.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const categoryData = {
        name: 'Toys & Games!!!',
        description: 'Fun for all ages',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(categoryData),
      });

      expect(response.status).toBe(201);
      const result = await response.json();
      expect(result).toHaveProperty('slug', 'toys-games');
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 12', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat12.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const categoryData = {
        name: 'Unauthorized Category',
        description: 'This should fail',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(categoryData),
      });

      expect(response.status).toBe(401);
    });

    it('should return 422 Bad Request when required fields are missing', async () => {
      const testUser = await createTestUser('password123', 'Test User 13', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat13.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const invalidData = {
        description: 'Missing name field',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidData),
      });

      expect(response.status).toBe(422);
    });

    it('should return 422 Bad Request when name is empty string', async () => {
      const testUser = await createTestUser('password123', 'Test User 14', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat14.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const invalidData = {
        name: '',
        description: 'Empty name',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidData),
      });

      expect(response.status).toBe(422);
    });

    it('should return 409 Conflict when creating category with duplicate slug', async () => {
      const testUser = await createTestUser('password123', 'Test User Duplicate Slug', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-duplicate-slug.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      // Create first category
      const firstCategoryData = {
        name: 'Electronics',
        description: 'First electronics category',
      };

      const firstResponse = await app.request(`/api/dashboard/stores/${store.id}/categories`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(firstCategoryData),
      });

      expect(firstResponse.status).toBe(201);
      const firstResult = await firstResponse.json();
      expect(firstResult).toHaveProperty('slug', 'electronics');

      // Try to create second category with name that generates same slug
      const secondCategoryData = {
        name: 'Electronics',
        description: 'Second electronics category',
      };

      const secondResponse = await app.request(`/api/dashboard/stores/${store.id}/categories`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(secondCategoryData),
      });

      expect(secondResponse.status).toBe(409);
      const errorResult = await secondResponse.json();
      expect(errorResult).toHaveProperty('message');
      expect(errorResult.message).toContain('already exists');
    });

    it('should return 409 Conflict when creating category with name that generates duplicate slug (case insensitive)', async () => {
      const testUser = await createTestUser('password123', 'Test User Duplicate Case', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-duplicate-case.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      // Create first category
      const firstCategoryData = {
        name: 'Home & Garden',
        description: 'First category',
      };

      const firstResponse = await app.request(`/api/dashboard/stores/${store.id}/categories`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(firstCategoryData),
      });

      expect(firstResponse.status).toBe(201);
      const firstResult = await firstResponse.json();
      expect(firstResult).toHaveProperty('slug', 'home-garden');

      // Try to create second category with different case/spacing that generates same slug
      const secondCategoryData = {
        name: 'HOME & GARDEN',
        description: 'Second category with different case',
      };

      const secondResponse = await app.request(`/api/dashboard/stores/${store.id}/categories`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(secondCategoryData),
      });

      expect(secondResponse.status).toBe(409);
    });

    it('should return 409 Conflict when creating category with name that generates duplicate slug (special characters)', async () => {
      const testUser = await createTestUser('password123', 'Test User Duplicate Special', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-duplicate-special.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      // Create first category
      const firstCategoryData = {
        name: 'Toys & Games',
        description: 'First category',
      };

      const firstResponse = await app.request(`/api/dashboard/stores/${store.id}/categories`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(firstCategoryData),
      });

      expect(firstResponse.status).toBe(201);
      const firstResult = await firstResponse.json();
      expect(firstResult).toHaveProperty('slug', 'toys-games');

      // Try to create second category with different special characters that generates same slug
      const secondCategoryData = {
        name: 'Toys!!! & Games!!!',
        description: 'Second category with different special characters',
      };

      const secondResponse = await app.request(`/api/dashboard/stores/${store.id}/categories`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(secondCategoryData),
      });

      expect(secondResponse.status).toBe(409);
    });
  });

  describe('PUT /api/dashboard/stores/{storeId}/categories/{categoryId}', () => {
    it('should return 200 OK when category is updated successfully', async () => {
      const testUser = await createTestUser('password123', 'Test User 15', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat15.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [category] = await db
        .insert(categories)
        .values({
          name: 'Old Name',
          slug: 'old-name',
          description: 'Old description',
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const updateData = {
        name: 'Updated Category Name',
        description: 'Updated description',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/${category.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('id', category.id);
      expect(result).toHaveProperty('name', 'Updated Category Name');
      expect(result).toHaveProperty('slug', 'updated-category-name');
      expect(result).toHaveProperty('description', 'Updated description');
    });

    it('should return 404 Not Found when updating non-existent category', async () => {
      const testUser = await createTestUser('password123', 'Test User 16', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat16.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const nonExistentId = '00000000-0000-0000-0000-000000000000';
      const updateData = {
        name: 'Should Not Update',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/${nonExistentId}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(404);
    });

    it('should allow partial updates', async () => {
      const testUser = await createTestUser('password123', 'Test User 17', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat17.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [category] = await db
        .insert(categories)
        .values({
          name: 'Original Name',
          slug: 'original-name',
          description: 'Original description',
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const updateData = {
        description: 'Only updating description',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/${category.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('name', 'Original Name');
      expect(result).toHaveProperty('description', 'Only updating description');
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 18', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat18.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [category] = await db
        .insert(categories)
        .values({
          name: 'Test Category',
          slug: 'test-category',
          description: 'Test',
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const updateData = {
        name: 'Should Fail',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/${category.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(401);
    });
  });

  describe('DELETE /api/dashboard/stores/{storeId}/categories/{categoryId}', () => {
    it('should return 200 OK when category is deleted successfully', async () => {
      const testUser = await createTestUser('password123', 'Test User 19', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat19.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [category] = await db
        .insert(categories)
        .values({
          name: 'To Be Deleted',
          slug: 'to-be-deleted',
          description: 'This will be deleted',
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/${category.id}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('id', category.id);

      // Verify category is actually deleted
      const deletedCategory = await db.select().from(categories).where(eq(categories.id, category.id)).limit(1);
      expect(deletedCategory.length).toBe(0);
    });

    it('should return 404 Not Found when deleting non-existent category', async () => {
      const testUser = await createTestUser('password123', 'Test User 20', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat20.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/${nonExistentId}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User 21', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat21.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [category] = await db
        .insert(categories)
        .values({
          name: 'Protected Category',
          slug: 'protected-category',
          description: 'Protected',
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/${category.id}`, {
        method: 'DELETE',
      });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/dashboard/stores/{storeId}/categories/slug/{categorySlug}', () => {
    it('should return 200 OK with category details when fetched by slug', async () => {
      const testUser = await createTestUser('password123', 'Test User 22', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat22.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [category] = await db
        .insert(categories)
        .values({
          name: 'Furniture',
          slug: 'furniture',
          description: 'Home and office furniture',
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/slug/furniture`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('id', category.id);
      expect(result).toHaveProperty('name', 'Furniture');
      expect(result).toHaveProperty('slug', 'furniture');
    });

    it('should return 404 Not Found when slug does not exist', async () => {
      const testUser = await createTestUser('password123', 'Test User 23', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat23.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/slug/non-existent-slug`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });
  });

  describe('PUT /api/dashboard/stores/{storeId}/categories/slug/{categorySlug}', () => {
    it('should return 200 OK when category is updated by slug', async () => {
      const testUser = await createTestUser('password123', 'Test User 24', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat24.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      await db.insert(categories).values({
        name: 'Old Slug Name',
        slug: 'old-slug',
        description: 'Old description',
        storeId: store.id,
        creatorId: testUser.user.id,
      });

      const updateData = {
        name: 'New Slug Name',
        description: 'New description',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/slug/old-slug`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('name', 'New Slug Name');
      expect(result).toHaveProperty('slug', 'new-slug-name');
      expect(result).toHaveProperty('description', 'New description');
    });

    it('should return 404 Not Found when updating non-existent slug', async () => {
      const testUser = await createTestUser('password123', 'Test User 25', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat25.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const updateData = {
        name: 'Should Not Update',
      };

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/slug/non-existent`, {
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

  describe('DELETE /api/dashboard/stores/{storeId}/categories/slug/{categorySlug}', () => {
    it('should return 200 OK when category is deleted by slug', async () => {
      const testUser = await createTestUser('password123', 'Test User 26', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat26.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      await db.insert(categories).values({
        name: 'Delete By Slug',
        slug: 'delete-by-slug',
        description: 'Will be deleted',
        storeId: store.id,
        creatorId: testUser.user.id,
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/slug/delete-by-slug`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('slug', 'delete-by-slug');
    });

    it('should return 404 Not Found when deleting non-existent slug', async () => {
      const testUser = await createTestUser('password123', 'Test User 27', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat27.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/slug/non-existent`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });
  });

  describe('PUT /api/dashboard/stores/{storeId}/categories/{categoryId}/icon', () => {
    it('should return 200 OK when icon is uploaded successfully', async () => {
      const testUser = await createTestUser('password123', 'Test User 28', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat28.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [category] = await db
        .insert(categories)
        .values({
          name: 'Icon Test',
          slug: 'icon-test',
          description: 'Testing icon upload',
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      // Create a minimal valid PNG file (1x1 transparent pixel)
      const imageContent = new Uint8Array([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00,
        0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00,
        0x0d, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d,
        0xb4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
      ]);
      const file = new File([imageContent], 'test-icon.png', { type: 'image/png' });

      const formData = new FormData();
      formData.append('file', file);

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/${category.id}/icon`, {
        method: 'PUT',
        headers: createAuthHeader(testUser.session.token),
        body: formData,
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('icon');
      expect(result.icon).not.toBeNull();
      expect(result.icon).toHaveProperty('key');
      expect(result.icon).toHaveProperty('url');
    });

    it('should return 404 Not Found when category does not exist', async () => {
      const testUser = await createTestUser('password123', 'Test User 29', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat29.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const nonExistentId = '00000000-0000-0000-0000-000000000000';
      const imageContent = new Uint8Array([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00,
        0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00,
        0x0d, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d,
        0xb4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
      ]);
      const file = new File([imageContent], 'test-icon.png', { type: 'image/png' });

      const formData = new FormData();
      formData.append('file', file);

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/${nonExistentId}/icon`, {
        method: 'PUT',
        headers: createAuthHeader(testUser.session.token),
        body: formData,
      });

      expect(response.status).toBe(404);
    });

    it('should return 422 when file is missing', async () => {
      const testUser = await createTestUser('password123', 'Test User 30', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat30.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [category] = await db
        .insert(categories)
        .values({
          name: 'No File',
          slug: 'no-file',
          description: 'Missing file test',
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const formData = new FormData();

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/${category.id}/icon`, {
        method: 'PUT',
        headers: createAuthHeader(testUser.session.token),
        body: formData,
      });

      expect(response.status).toBe(422);
    });
  });

  describe('DELETE /api/dashboard/stores/{storeId}/categories/{categoryId}/icon', () => {
    it('should return 200 OK when icon is deleted successfully', async () => {
      const testUser = await createTestUser('password123', 'Test User 31', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat31.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [category] = await db
        .insert(categories)
        .values({
          name: 'Delete Icon',
          slug: 'delete-icon',
          description: 'Has icon to delete',
          icon: 'existing-icon.png',
          storeId: store.id,
          creatorId: testUser.user.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/${category.id}/icon`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('icon', null);
    });

    it('should return 404 Not Found when category does not exist', async () => {
      const testUser = await createTestUser('password123', 'Test User 32', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat32.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const nonExistentId = '00000000-0000-0000-0000-000000000000';

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/${nonExistentId}/icon`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });
  });

  describe('PUT /api/dashboard/stores/{storeId}/categories/slug/{categorySlug}/icon', () => {
    it('should return 200 OK when icon is uploaded by slug', async () => {
      const testUser = await createTestUser('password123', 'Test User 33', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat33.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      await db.insert(categories).values({
        name: 'Slug Icon Test',
        slug: 'slug-icon-test',
        description: 'Testing icon upload by slug',
        storeId: store.id,
        creatorId: testUser.user.id,
      });

      const imageContent = new Uint8Array([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00,
        0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00,
        0x0d, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d,
        0xb4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
      ]);
      const file = new File([imageContent], 'test-icon.png', { type: 'image/png' });

      const formData = new FormData();
      formData.append('file', file);

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/slug/slug-icon-test/icon`, {
        method: 'PUT',
        headers: createAuthHeader(testUser.session.token),
        body: formData,
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('icon');
      expect(result.icon).not.toBeNull();
      expect(result.icon).toHaveProperty('key');
      expect(result.icon).toHaveProperty('url');
    });

    it('should return 404 Not Found when slug does not exist', async () => {
      const testUser = await createTestUser('password123', 'Test User 34', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat34.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const imageContent = new Uint8Array([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00,
        0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00,
        0x0d, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d,
        0xb4, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
      ]);
      const file = new File([imageContent], 'test-icon.png', { type: 'image/png' });

      const formData = new FormData();
      formData.append('file', file);

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/slug/non-existent/icon`, {
        method: 'PUT',
        headers: createAuthHeader(testUser.session.token),
        body: formData,
      });

      expect(response.status).toBe(404);
    });
  });

  describe('DELETE /api/dashboard/stores/{storeId}/categories/slug/{categorySlug}/icon', () => {
    it('should return 200 OK when icon is deleted by slug', async () => {
      const testUser = await createTestUser('password123', 'Test User 35', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat35.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      await db.insert(categories).values({
        name: 'Delete Icon By Slug',
        slug: 'delete-icon-by-slug',
        description: 'Has icon to delete',
        icon: 'existing-icon-slug.png',
        storeId: store.id,
        creatorId: testUser.user.id,
      });

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/slug/delete-icon-by-slug/icon`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toHaveProperty('icon', null);
    });

    it('should return 404 Not Found when slug does not exist', async () => {
      const testUser = await createTestUser('password123', 'Test User 36', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-cat36.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/slug/non-existent/icon`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/dashboard/stores/{storeId}/categories/is-name-available', () => {
    it('should return true when category name is available', async () => {
      const testUser = await createTestUser('password123', 'Test User Name Available', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-name-available.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(
        `/api/dashboard/stores/${store.id}/categories/is-name-available?name=Available Category`,
        {
          method: 'GET',
          headers: createAuthHeader(testUser.session.token),
        },
      );

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toBe(true);
    });

    it('should return false when category name is not available', async () => {
      const testUser = await createTestUser('password123', 'Test User Name Not Available', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-name-not-available.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      await db.insert(categories).values({
        name: 'Existing Category',
        slug: 'existing-category',
        description: 'This category already exists',
        storeId: store.id,
        creatorId: testUser.user.id,
      });

      const response = await app.request(
        `/api/dashboard/stores/${store.id}/categories/is-name-available?name=Existing Category`,
        {
          method: 'GET',
          headers: createAuthHeader(testUser.session.token),
        },
      );

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toBe(false);
    });

    it('should return true when category exists in different store', async () => {
      const testUser = await createTestUser('password123', 'Test User Cross Store', 'admin');

      const [store1] = await db
        .insert(stores)
        .values({
          name: 'Store 1',
          domain: 'store1-name-check.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const [store2] = await db
        .insert(stores)
        .values({
          name: 'Store 2',
          domain: 'store2-name-check.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      // Create category in store1
      await db.insert(categories).values({
        name: 'Shared Category',
        slug: 'shared-category',
        description: 'Category in store 1',
        storeId: store1.id,
        creatorId: testUser.user.id,
      });

      // Check availability in store2 (should be available since it's a different store)
      const response = await app.request(
        `/api/dashboard/stores/${store2.id}/categories/is-name-available?name=Shared Category`,
        {
          method: 'GET',
          headers: createAuthHeader(testUser.session.token),
        },
      );

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toBe(true);
    });

    it('should return 401 Unauthorized when not authenticated', async () => {
      const testUser = await createTestUser('password123', 'Test User Unauthorized Name', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-unauthorized-name.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(
        `/api/dashboard/stores/${store.id}/categories/is-name-available?name=test-category`,
        {
          method: 'GET',
        },
      );

      expect(response.status).toBe(401);
    });

    it('should return 422 when name query parameter is missing', async () => {
      const testUser = await createTestUser('password123', 'Test User Missing Name', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-missing-name.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/is-name-available`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(422);
    });

    it('should return 422 when name query parameter is too short', async () => {
      const testUser = await createTestUser('password123', 'Test User Short Name', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Test Store',
          domain: 'test-store-short-name.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(`/api/dashboard/stores/${store.id}/categories/is-name-available?name=a`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(response.status).toBe(422);
    });

    it('should return true when checking empty store', async () => {
      const testUser = await createTestUser('password123', 'Test User Empty Store', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'Empty Store',
          domain: 'empty-store-name-check.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      const response = await app.request(
        `/api/dashboard/stores/${store.id}/categories/is-name-available?name=Any Category Name`,
        {
          method: 'GET',
          headers: createAuthHeader(testUser.session.token),
        },
      );

      expect(response.status).toBe(200);
      const result = await response.json();
      expect(result).toBe(true);
    });
  });

  describe('End-to-end category flow', () => {
    it('should complete full CRUD cycle for a category', async () => {
      const testUser = await createTestUser('password123', 'Test User E2E', 'admin');

      const [store] = await db
        .insert(stores)
        .values({
          name: 'E2E Store',
          domain: 'e2e-store.example.com',
          organizationId: testUser.organization.id,
        })
        .returning();

      // 1. Create category
      const createResponse = await app.request(`/api/dashboard/stores/${store.id}/categories`, {
        method: 'POST',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'E2E Category',
          description: 'End to end test',
        }),
      });

      expect(createResponse.status).toBe(201);
      const created = await createResponse.json();
      expect(created).toHaveProperty('id');

      // 2. Fetch by ID
      const getResponse = await app.request(`/api/dashboard/stores/${store.id}/categories/${created.id}`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(getResponse.status).toBe(200);
      const fetched = await getResponse.json();
      expect(fetched).toHaveProperty('name', 'E2E Category');

      // 3. Update category
      const updateResponse = await app.request(`/api/dashboard/stores/${store.id}/categories/${created.id}`, {
        method: 'PUT',
        headers: {
          ...createAuthHeader(testUser.session.token),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Updated E2E Category',
        }),
      });

      expect(updateResponse.status).toBe(200);
      const updated = await updateResponse.json();
      expect(updated).toHaveProperty('name', 'Updated E2E Category');

      // 4. Delete category
      const deleteResponse = await app.request(`/api/dashboard/stores/${store.id}/categories/${created.id}`, {
        method: 'DELETE',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(deleteResponse.status).toBe(200);

      // 5. Verify deletion
      const verifyResponse = await app.request(`/api/dashboard/stores/${store.id}/categories/${created.id}`, {
        method: 'GET',
        headers: createAuthHeader(testUser.session.token),
      });

      expect(verifyResponse.status).toBe(404);
    });
  });
});
