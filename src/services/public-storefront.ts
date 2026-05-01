import { and, asc, desc, eq, exists, gte, inArray, isNull, lte, type SQL } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../lib/db.js';
import { categories, productCategories, products, stores } from '../models/index.js';
import type { PaginatedResult } from '../schemas/pagination.js';
import type {
  PublicCategoriesQuery,
  PublicCategory,
  PublicCategoryWithChildren,
} from '../schemas/public-categories.js';
import type { PublicProduct, PublicProductsQuery } from '../schemas/public-products.js';
import type { PublicStore } from '../schemas/public-stores.js';
import { whereBuilder } from '../utils/where-builder.js';
import { constructUrl } from './storage.js';

const isUUID = (value: string) => z.uuid().safeParse(value).success;

const toPublicStore = (store: typeof stores.$inferSelect): PublicStore => ({
  id: store.id,
  name: store.name,
  domain: store.domain,
  description: store.description,
  logo: store.logo ? { key: store.logo, url: constructUrl('store-logos', store.logo) } : null,
  theme: store.theme,
  type: store.type,
  defaultCurrency: store.defaultCurrency,
  allowedCurrencies: store.allowedCurrencies,
});

const toPublicCategory = (category: typeof categories.$inferSelect): PublicCategory => ({
  id: category.id,
  name: category.name,
  slug: category.slug,
  description: category.description,
  icon: category.icon ? { key: category.icon, url: constructUrl('category-icons', category.icon) } : null,
  isMain: category.isMain,
  parentId: category.parentId,
  visible: category.visible,
});

const toPublicProduct = (
  storeId: string,
  product: typeof products.$inferSelect & {
    productCategories?: Array<{ category: typeof categories.$inferSelect }>;
  },
): PublicProduct => ({
  id: product.id,
  name: product.name,
  description: product.description,
  price: product.price,
  quantity: product.quantity,
  visible: product.visible,
  images: product.images.map((key) => ({ key, url: constructUrl('product-images', key) })),
  categories:
    product.productCategories
      ?.filter((item) => item.category.visible && item.category.storeId === storeId)
      .map((item) => toPublicCategory(item.category)) ?? [],
});

export const resolveStoreByRef = async (storeRef: string) => {
  if (isUUID(storeRef)) {
    const store = await db.query.stores.findFirst({
      where: eq(stores.id, storeRef),
    });
    if (store) return store;
  }

  return db.query.stores.findFirst({
    where: eq(stores.domain, storeRef),
  });
};

export const getPublicStore = async (storeRef: string): Promise<PublicStore | null> => {
  const store = await resolveStoreByRef(storeRef);
  if (!store) return null;
  return toPublicStore(store);
};

export const getPublicStoreProducts = async (
  storeRef: string,
  queryObject: PublicProductsQuery,
): Promise<PaginatedResult<PublicProduct> | null> => {
  const store = await resolveStoreByRef(storeRef);
  if (!store) return null;

  const {
    q,
    categories: categoryIds = [],
    page = 1,
    limit = 10,
    sort = 'asc',
    sortBy = 'createdAt',
    minPrice,
    maxPrice,
    inStock,
  } = queryObject;

  const where = whereBuilder()
    .filter(products.storeId, store.id)
    .filter(products.visible, true)
    .search([products.name, products.description], q)
    .where(minPrice !== undefined ? gte(products.price, minPrice) : undefined)
    .where(maxPrice !== undefined ? lte(products.price, maxPrice) : undefined)
    .where(inStock === true ? gte(products.quantity, 1) : undefined)
    .where(inStock === false ? eq(products.quantity, 0) : undefined)
    .where(
      categoryIds.length
        ? exists(
            db
              .select({ id: productCategories.productId })
              .from(productCategories)
              .where(
                and(eq(productCategories.productId, products.id), inArray(productCategories.categoryId, categoryIds)),
              ),
          )
        : undefined,
    )
    .done();

  const offset = (page - 1) * limit;
  const orderBy = sort === 'asc' ? asc(products[sortBy]) : desc(products[sortBy]);

  const items = await db.query.products.findMany({
    where,
    orderBy,
    limit,
    offset,
    with: {
      productCategories: {
        with: {
          category: true,
        },
      },
    },
  });

  const total = await db.$count(products, where as SQL | undefined);

  return {
    items: items.map((item) => toPublicProduct(store.id, item)),
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getPublicStoreProductById = async (storeRef: string, productId: string): Promise<PublicProduct | null> => {
  const store = await resolveStoreByRef(storeRef);
  if (!store) return null;

  const product = await db.query.products.findFirst({
    where: and(eq(products.id, productId), eq(products.storeId, store.id), eq(products.visible, true)),
    with: {
      productCategories: {
        with: {
          category: true,
        },
      },
    },
  });

  if (!product) return null;
  return toPublicProduct(store.id, product);
};

export const getPublicStoreCategories = async (
  storeRef: string,
  queryObject: PublicCategoriesQuery,
): Promise<PaginatedResult<PublicCategory> | null> => {
  const store = await resolveStoreByRef(storeRef);
  if (!store) return null;

  const { q, page = 1, limit = 10, sort = 'asc', sortBy = 'createdAt', isMain, parentId } = queryObject;
  const parentClause =
    parentId === undefined
      ? undefined
      : parentId === 'null'
        ? isNull(categories.parentId)
        : eq(categories.parentId, parentId);

  const where = whereBuilder()
    .filter(categories.storeId, store.id)
    .filter(categories.visible, true)
    .search([categories.name, categories.description], q)
    .filter(categories.isMain, isMain)
    .where(parentClause)
    .done();

  const offset = (page - 1) * limit;
  const orderBy = sort === 'asc' ? asc(categories[sortBy]) : desc(categories[sortBy]);

  const items = await db.query.categories.findMany({
    where,
    orderBy,
    limit,
    offset,
  });

  const total = await db.$count(categories, where as SQL | undefined);

  return {
    items: items.map(toPublicCategory),
    meta: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const getPublicStoreCategoryWithChildren = async (
  storeRef: string,
  categoryId: string,
): Promise<PublicCategoryWithChildren | null> => {
  const store = await resolveStoreByRef(storeRef);
  if (!store) return null;

  const category = await db.query.categories.findFirst({
    where: and(eq(categories.id, categoryId), eq(categories.storeId, store.id), eq(categories.visible, true)),
  });
  if (!category) return null;

  const children = await db.query.categories.findMany({
    where: and(eq(categories.storeId, store.id), eq(categories.parentId, category.id), eq(categories.visible, true)),
    orderBy: asc(categories.name),
  });

  return {
    ...toPublicCategory(category),
    children: children.map(toPublicCategory),
  };
};
