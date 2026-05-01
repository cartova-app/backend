import { HttpNotFound } from '@httpx/exception';
import { Hono } from 'hono';
import {
  getPublicStoreCategoryWithChildren,
  getPublicStore,
  getPublicStoreCategories,
  getPublicStoreProductById,
  getPublicStoreProducts,
} from '../../../services/public-storefront.js';
import {
  getPublicStoreCategoriesRoute,
  getPublicStoreCategoryWithChildrenRoute,
  getPublicStoreProductByIdRoute,
  getPublicStoreProductsRoute,
  getPublicStoreRoute,
} from './config.js';

const router = new Hono();

router.get('/:storeRef', ...getPublicStoreRoute, async (c) => {
  const { storeRef } = c.req.valid('param');
  const store = await getPublicStore(storeRef);
  if (!store) throw new HttpNotFound('Store not found');
  return c.json(store);
});

router.get('/:storeRef/products', ...getPublicStoreProductsRoute, async (c) => {
  const { storeRef } = c.req.valid('param');
  const result = await getPublicStoreProducts(storeRef, c.req.valid('query'));
  if (!result) throw new HttpNotFound('Store not found');
  return c.json(result);
});

router.get('/:storeRef/products/:productId', ...getPublicStoreProductByIdRoute, async (c) => {
  const { storeRef, productId } = c.req.valid('param');
  const result = await getPublicStoreProductById(storeRef, productId);
  if (!result) throw new HttpNotFound('Product not found');
  return c.json(result);
});

router.get('/:storeRef/categories', ...getPublicStoreCategoriesRoute, async (c) => {
  const { storeRef } = c.req.valid('param');
  const result = await getPublicStoreCategories(storeRef, c.req.valid('query'));
  if (!result) throw new HttpNotFound('Store not found');
  return c.json(result);
});

router.get('/:storeRef/categories/:categoryId/children', ...getPublicStoreCategoryWithChildrenRoute, async (c) => {
  const { storeRef, categoryId } = c.req.valid('param');
  const result = await getPublicStoreCategoryWithChildren(storeRef, categoryId);
  if (!result) throw new HttpNotFound('Category not found');
  return c.json(result);
});

export default router;
