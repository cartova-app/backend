import { describe, expect, it } from 'vitest';
import app from '../../../../src/app.js';
import { categories, productCategories, products, stores } from '../../../../src/models/index.js';
import { createTestUser } from '../../../utils/auth.js';
import { getDatabase } from '../../../utils/database.js';
import '../../setup.js';

describe('Public Storefront API', () => {
  const db = getDatabase();

  it('gets a store by id and by domain without auth', async () => {
    const testUser = await createTestUser('password123', 'Public User 1', 'admin');
    const [store] = await db
      .insert(stores)
      .values({
        name: 'Public Store',
        domain: 'public-store.example.com',
        logo: 'logo.png',
        organizationId: testUser.organization.id,
      })
      .returning();

    const byId = await app.request(`/api/public/stores/${store.id}`);
    expect(byId.status).toBe(200);
    const byIdResult = await byId.json();
    expect(byIdResult.id).toBe(store.id);
    expect(byIdResult).not.toHaveProperty('organizationId');

    const byDomain = await app.request(`/api/public/stores/${store.domain}`);
    expect(byDomain.status).toBe(200);
    const byDomainResult = await byDomain.json();
    expect(byDomainResult.id).toBe(store.id);
  });

  it('returns 404 when store is not found', async () => {
    const response = await app.request('/api/public/stores/unknown-store.example.com');
    expect(response.status).toBe(404);
  });

  it('returns only visible products and supports filters', async () => {
    const testUser = await createTestUser('password123', 'Public User 2', 'admin');
    const [store] = await db
      .insert(stores)
      .values({
        name: 'Products Store',
        domain: 'products-store.example.com',
        organizationId: testUser.organization.id,
      })
      .returning();

    const [phonesCategory] = await db
      .insert(categories)
      .values({
        name: 'Phones',
        slug: 'phones',
        visible: true,
        storeId: store.id,
        creatorId: testUser.user.id,
      })
      .returning();

    const [hiddenCategory] = await db
      .insert(categories)
      .values({
        name: 'Hidden Category',
        slug: 'hidden-category',
        visible: false,
        storeId: store.id,
        creatorId: testUser.user.id,
      })
      .returning();

    const [visibleInStock] = await db
      .insert(products)
      .values({
        name: 'Phone A',
        description: 'Great phone',
        price: 100,
        quantity: 10,
        visible: true,
        storeId: store.id,
        creatorId: testUser.user.id,
      })
      .returning();

    const [visibleOutOfStock] = await db
      .insert(products)
      .values({
        name: 'Phone B',
        description: 'Great phone B',
        price: 250,
        quantity: 0,
        visible: true,
        storeId: store.id,
        creatorId: testUser.user.id,
      })
      .returning();

    const [hiddenProduct] = await db
      .insert(products)
      .values({
        name: 'Hidden Product',
        description: 'Should never show',
        price: 500,
        quantity: 2,
        visible: false,
        storeId: store.id,
        creatorId: testUser.user.id,
      })
      .returning();

    await db.insert(productCategories).values([
      { productId: visibleInStock.id, categoryId: phonesCategory.id },
      { productId: visibleOutOfStock.id, categoryId: hiddenCategory.id },
      { productId: hiddenProduct.id, categoryId: phonesCategory.id },
    ]);

    const response = await app.request(
      `/api/public/stores/${store.domain}/products?q=Phone&minPrice=50&maxPrice=150&inStock=true&categories=${phonesCategory.id}`,
    );

    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.items).toHaveLength(1);
    expect(result.items[0].name).toBe('Phone A');
    expect(result.items[0]).not.toHaveProperty('creatorId');
    expect(result.items[0]).not.toHaveProperty('storeId');
    expect(result.items[0]).not.toHaveProperty('creator');
    expect(result.meta.total).toBe(1);
  });

  it('filters products with inStock=false correctly', async () => {
    const testUser = await createTestUser('password123', 'Public User 5', 'admin');
    const [store] = await db
      .insert(stores)
      .values({
        name: 'Stock Filter Store',
        domain: 'stock-filter-store.example.com',
        organizationId: testUser.organization.id,
      })
      .returning();

    await db.insert(products).values({
      name: 'In Stock Product',
      price: 50,
      quantity: 5,
      visible: true,
      storeId: store.id,
      creatorId: testUser.user.id,
    });

    await db.insert(products).values({
      name: 'Out of Stock Product',
      price: 50,
      quantity: 0,
      visible: true,
      storeId: store.id,
      creatorId: testUser.user.id,
    });

    const response = await app.request(`/api/public/stores/${store.id}/products?inStock=false`);
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.items).toHaveLength(1);
    expect(result.items[0].name).toBe('Out of Stock Product');
  });

  it('excludes hidden categories from product embedded categories list', async () => {
    const testUser = await createTestUser('password123', 'Public User 6', 'admin');
    const [store] = await db
      .insert(stores)
      .values({
        name: 'Hidden Cat Store',
        domain: 'hidden-cat-store.example.com',
        organizationId: testUser.organization.id,
      })
      .returning();

    const [visibleCat] = await db
      .insert(categories)
      .values({
        name: 'Visible Cat',
        slug: 'visible-cat',
        visible: true,
        storeId: store.id,
        creatorId: testUser.user.id,
      })
      .returning();

    const [hiddenCat] = await db
      .insert(categories)
      .values({
        name: 'Hidden Cat',
        slug: 'hidden-cat',
        visible: false,
        storeId: store.id,
        creatorId: testUser.user.id,
      })
      .returning();

    const [product] = await db
      .insert(products)
      .values({
        name: 'Test Product',
        price: 50,
        quantity: 5,
        visible: true,
        storeId: store.id,
        creatorId: testUser.user.id,
      })
      .returning();

    await db.insert(productCategories).values([
      { productId: product.id, categoryId: visibleCat.id },
      { productId: product.id, categoryId: hiddenCat.id },
    ]);

    const response = await app.request(`/api/public/stores/${store.id}/products`);
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.items).toHaveLength(1);
    expect(result.items[0].categories).toHaveLength(1);
    expect(result.items[0].categories[0].name).toBe('Visible Cat');
  });

  it('filters categories with isMain=false correctly', async () => {
    const testUser = await createTestUser('password123', 'Public User 7', 'admin');
    const [store] = await db
      .insert(stores)
      .values({
        name: 'Main Filter Store',
        domain: 'main-filter-store.example.com',
        organizationId: testUser.organization.id,
      })
      .returning();

    await db.insert(categories).values({
      name: 'Main Category',
      slug: 'main-cat',
      isMain: true,
      visible: true,
      storeId: store.id,
      creatorId: testUser.user.id,
    });

    await db.insert(categories).values({
      name: 'Sub Category',
      slug: 'sub-cat',
      isMain: false,
      visible: true,
      storeId: store.id,
      creatorId: testUser.user.id,
    });

    const response = await app.request(`/api/public/stores/${store.id}/categories?isMain=false`);
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.items).toHaveLength(1);
    expect(result.items[0].name).toBe('Sub Category');
  });

  it('supports products pagination metadata', async () => {
    const testUser = await createTestUser('password123', 'Public User 3', 'admin');
    const [store] = await db
      .insert(stores)
      .values({
        name: 'Pagination Products Store',
        domain: 'pagination-products-store.example.com',
        organizationId: testUser.organization.id,
      })
      .returning();

    for (let i = 1; i <= 3; i++) {
      await db.insert(products).values({
        name: `Product ${i}`,
        price: i * 10,
        quantity: 1,
        visible: true,
        storeId: store.id,
        creatorId: testUser.user.id,
      });
    }

    const response = await app.request(`/api/public/stores/${store.id}/products?page=2&limit=2`);
    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.items).toHaveLength(1);
    expect(result.meta.page).toBe(2);
    expect(result.meta.limit).toBe(2);
    expect(result.meta.total).toBe(3);
    expect(result.meta.totalPages).toBe(2);
  });

  it('returns only visible categories and supports filters', async () => {
    const testUser = await createTestUser('password123', 'Public User 4', 'admin');
    const [store] = await db
      .insert(stores)
      .values({
        name: 'Categories Store',
        domain: 'categories-store.example.com',
        organizationId: testUser.organization.id,
      })
      .returning();

    const [mainCategory] = await db
      .insert(categories)
      .values({
        name: 'Main',
        slug: 'main',
        isMain: true,
        visible: true,
        storeId: store.id,
        creatorId: testUser.user.id,
      })
      .returning();

    await db.insert(categories).values({
      name: 'Child',
      slug: 'child',
      isMain: false,
      visible: true,
      parentId: mainCategory.id,
      storeId: store.id,
      creatorId: testUser.user.id,
    });

    await db.insert(categories).values({
      name: 'Hidden',
      slug: 'hidden',
      isMain: true,
      visible: false,
      storeId: store.id,
      creatorId: testUser.user.id,
    });

    const response = await app.request(
      `/api/public/stores/${store.domain}/categories?q=Main&isMain=true&parentId=null&page=1&limit=5`,
    );

    expect(response.status).toBe(200);
    const result = await response.json();
    expect(result.items).toHaveLength(1);
    expect(result.items[0].name).toBe('Main');
    expect(result.items[0]).not.toHaveProperty('creatorId');
    expect(result.items[0]).not.toHaveProperty('storeId');
    expect(result.items[0]).not.toHaveProperty('creator');
    expect(result.meta.total).toBe(1);
  });
});
