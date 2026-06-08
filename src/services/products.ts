import { HttpNotFound } from '@httpx/exception';
import { and, asc, desc, eq, exists, inArray } from 'drizzle-orm';
import { db } from '../lib/db.js';
import { products } from '../models/index.js';
import { productCategories } from '../models/product-categories.js';
import type { Category } from '../schemas/categories.js';
import type { ProductCreate, ProductQuery, ProductUpdate } from '../schemas/products.js';
import { whereBuilder } from '../utils/where-builder.js';
import { ProductEvent, publishProductEvent } from './products-events-publisher.js';
import { constructUrl } from './storage.js';

const toProductDTO = <
  T extends {
    id: string;
    name: string;
    description: string | null;
    price: number;
    visible: boolean;
    quantity: number;
    createdAt: Date;
    updatedAt: Date;
    storeId: string;
    creatorId: string;
    images: string[];
    productCategories?: { category: unknown }[];
  },
>(
  product: T,
) => {
  return {
    id: product.id,
    name: product.name,
    description: product.description,
    price: product.price,
    visible: product.visible,
    quantity: product.quantity,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
    storeId: product.storeId,
    creatorId: product.creatorId,
    images: product.images.map((key) => ({ key, url: constructUrl('product-images', key) })),
    categories: product.productCategories?.map((category) => category.category as Category),
  };
};

export const getAllProducts = async (storeId: string, queryObject: ProductQuery) => {
  const { q, categories = [], page = 1, limit = 10, sort = 'asc', sortBy = 'createdAt' } = queryObject;

  const where = whereBuilder()
    .filter(products.storeId, storeId)
    .search([products.name, products.description], q)
    .where(
      categories.length
        ? exists(
            db
              .select({ id: productCategories.productId })
              .from(productCategories)
              .where(
                and(eq(productCategories.productId, products.id), inArray(productCategories.categoryId, categories)),
              ),
          )
        : undefined,
    )
    .done();

  const offset = (page - 1) * limit;

  const result = await db.query.products.findMany({
    where,
    orderBy: sort === 'asc' ? asc(products[sortBy]) : desc(products[sortBy]),
    limit,
    offset,
    with: {
      creator: true,
      productCategories: {
        with: {
          category: true,
        },
      },
    },
  });

  const total = await db.$count(products, where);

  return {
    items: result.map(toProductDTO),
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getProductById = async (storeId: string, productId: string) => {
  const product = await db.query.products.findFirst({
    where: and(eq(products.storeId, storeId), eq(products.id, productId)),
    with: {
      creator: true,
      productCategories: {
        with: {
          category: true,
        },
      },
    },
  });

  if (!product) throw new HttpNotFound('Product not found');

  return toProductDTO(product);
};

export const createProduct = async (productData: ProductCreate, creatorId: string, storeId: string) => {
  const { categories, ...payload } = productData;

  const [product] = await db
    .insert(products)
    .values({ ...payload, storeId, creatorId })
    .returning();

  if (categories?.length) {
    await db.insert(productCategories).values(
      categories.map((categoryId) => ({
        categoryId,
        productId: product!.id,
      })),
    );
  }

  if (product) {
    await publishProductEvent(ProductEvent.Created, {
      ...product,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
    });
  }

  return toProductDTO(product!);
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
    categories.length &&
      (await db.insert(productCategories).values(
        categories.map((categoryId) => ({
          categoryId,
          productId: productId,
        })),
      ));
  }

  if (updatedProduct) {
    await publishProductEvent(ProductEvent.Updated, {
      ...updatedProduct,
      createdAt: product.createdAt.toISOString(),
      updatedAt: product.updatedAt.toISOString(),
    });
  }

  return toProductDTO(updatedProduct!);
};

export const addImageToProduct = async (storeId: string, productId: string, imageKey: string) => {
  const product = await getProductById(storeId, productId);
  if (!product) throw new HttpNotFound('Product not found');

  const [updatedProduct] = await db
    .update(products)
    .set({ images: [...product.images.map((image) => image.key), imageKey] })
    .where(and(eq(products.storeId, storeId), eq(products.id, productId)))
    .returning();

  return toProductDTO(updatedProduct!);
};

export const removeImageFromProduct = async (storeId: string, productId: string, imageKey: string) => {
  const product = await getProductById(storeId, productId);
  if (!product) throw new HttpNotFound('Product not found');

  const updatedImages = product.images.map((image) => image.key).filter((key) => key !== imageKey);

  const [updatedProduct] = await db
    .update(products)
    .set({ images: updatedImages })
    .where(and(eq(products.storeId, storeId), eq(products.id, productId)))
    .returning();

  return toProductDTO(updatedProduct!);
};

export const deleteProduct = async (storeId: string, productId: string) => {
  const product = await getProductById(storeId, productId);
  if (!product) throw new HttpNotFound('Product not found');
  const [deletedProduct] = await db
    .delete(products)
    .where(and(eq(products.storeId, storeId), eq(products.id, productId)))
    .returning();

  await publishProductEvent(ProductEvent.Deleted, { id: productId });

  return toProductDTO(deletedProduct!);
};
