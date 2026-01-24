import { and, eq, getTableColumns } from 'drizzle-orm';
import { HTTPException } from 'hono/http-exception';
import { db } from '../lib/db.js';
import { saveImageToStorage } from '../lib/filemanager.js';
import { products, users } from '../models/index.js';
import type { ProductCreate, ProductQuery, ProductUpdate } from '../schemas/products.js';
import { CollectionQuery } from '../utils/collections.js';

// TODO: add categories to the response
export const getAllProducts = async (storeId: string, queryObject: ProductQuery) => {
  const { q, page = 1, limit = 10, categories = [], sort = 'asc', sortBy = 'createdAt' } = queryObject;

  const query = new CollectionQuery(
    db
      .select({
        ...getTableColumns(products),
        creator: getTableColumns(users),
      })
      .from(products)
      .$dynamic()
      .leftJoin(users, eq(products.creatorId, users.id)),
  );

  return query
    .filter(products.storeId, storeId)
    .search([products.name, products.description], q)
    .order(products[sortBy], sort)
    .filterIn(products.creatorId, categories)
    .getPaginatedResult({ page, limit });
};

export const getProductById = async (storeId: string, productId: string) => {
  return db.query.products.findFirst({
    where: and(eq(products.storeId, storeId), eq(products.id, productId)),
  });
};

export const createProduct = async (productData: ProductCreate, creatorId: string, storeId: string) => {
  const images = Array.isArray(productData.images)
    ? await Promise.all(productData.images?.map((image) => saveImageToStorage(image)) ?? [])
    : [];

  const [product] = await db
    .insert(products)
    .values({ ...productData, storeId, creatorId, images })
    .returning();

  return product;
};

export const updateProduct = async (storeId: string, productId: string, updateData: ProductUpdate) => {
  const product = await getProductById(storeId, productId);

  if (!product) throw new HTTPException(404, { message: 'Product not found' });

  let images = product.images;

  if (updateData.imagesToRemove && Array.isArray(updateData.imagesToRemove)) {
    images = images?.filter((image) => !updateData.imagesToRemove?.includes(image)) ?? [];
  }

  if (updateData.imagesToAdd && Array.isArray(updateData.imagesToAdd)) {
    const newImages = await Promise.all(updateData.imagesToAdd.map((image) => saveImageToStorage(image)));
    images = [...images, ...newImages];
  }

  const [updatedProduct] = await db
    .update(products)
    .set({ ...updateData, images })
    .where(and(eq(products.storeId, storeId), eq(products.id, productId)))
    .returning();

  return updatedProduct;
};

export const deleteProduct = async (storeId: string, productId: string) => {
  const product = await getProductById(storeId, productId);
  if (!product) throw new HTTPException(404, { message: 'Product not found' });
  const [deletedProduct] = await db
    .delete(products)
    .where(and(eq(products.storeId, storeId), eq(products.id, productId)))
    .returning();

  return deletedProduct;
};
