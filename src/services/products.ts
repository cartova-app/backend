import { HttpNotFound } from '@httpx/exception';
import { and, eq, getTableColumns, sql } from 'drizzle-orm';
import { db } from '../lib/db.js';
import { categories, products, users } from '../models/index.js';
import { productCategories } from '../models/product-categories.js';
import type { ProductCreate, ProductQuery, ProductUpdate } from '../schemas/products.js';
import { CollectionQuery } from '../utils/collections.js';

// TODO: add categories to the response
export const getAllProducts = async (storeId: string, queryObject: ProductQuery) => {
  const {
    q,
    page = 1,
    limit = 10,
    categories: categoriesFilter = [],
    sort = 'asc',
    sortBy = 'createdAt',
  } = queryObject;

  const query = new CollectionQuery(
    db
      .select({
        ...getTableColumns(products),
        creator: getTableColumns(users),
        categories: sql`COALESCE(
          json_agg(
            DISTINCT jsonb_build_object(
              'id', ${categories.id},
              'name', ${categories.name}
            )
          ) FILTER (WHERE ${categories.id} IS NOT NULL),
          '[]'
        )`.as('categories'),
      })
      .from(products)
      .leftJoin(users, eq(products.creatorId, users.id))
      .leftJoin(productCategories, eq(products.id, productCategories.productId))
      .leftJoin(categories, eq(productCategories.categoryId, categories.id))
      .$dynamic(),
  );

  return query
    .filter(products.storeId, storeId)
    .search([products.name, products.description], q)
    .order(products[sortBy], sort)
    .filterIn(products.creatorId, categoriesFilter)
    .getPaginatedResult({ page, limit });
};

export const getProductById = async (storeId: string, productId: string) => {
  return db.query.products.findFirst({
    where: and(eq(products.storeId, storeId), eq(products.id, productId)),
  });
};

export const createProduct = async (productData: ProductCreate, creatorId: string, storeId: string) => {
  const { categories, ...payload } = productData;

  const [product] = await db
    .insert(products)
    .values({ ...payload, storeId, creatorId })
    .returning();

  if (categories) {
    await db.insert(productCategories).values(
      categories.map((categoryId) => ({
        categoryId,
        productId: product!.id,
      })),
    );
  }

  return product;
};

export const updateProduct = async (storeId: string, productId: string, updateData: ProductUpdate) => {
  const product = await getProductById(storeId, productId);

  if (!product) throw new HttpNotFound('Product not found');

  const { categories, ...payload } = updateData;
  const [updatedProduct] = await db
    .update(products)
    .set(payload)
    .where(and(eq(products.storeId, storeId), eq(products.id, productId)))
    .returning();

  if (categories) {
    await db.delete(productCategories).where(eq(productCategories.productId, productId));
    await db.insert(productCategories).values(
      categories.map((categoryId) => ({
        categoryId,
        productId: productId,
      })),
    );
  }

  return updatedProduct;
};

export const deleteProduct = async (storeId: string, productId: string) => {
  const product = await getProductById(storeId, productId);
  if (!product) throw new HttpNotFound('Product not found');
  const [deletedProduct] = await db
    .delete(products)
    .where(and(eq(products.storeId, storeId), eq(products.id, productId)))
    .returning();

  return deletedProduct;
};
