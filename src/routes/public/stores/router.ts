import { HttpNotFound } from '@httpx/exception';
import { Hono } from 'hono';
import {
  getPublicStore,
  getPublicStoreCategories,
  getPublicStoreProducts,
} from '../../../services/public-storefront.js';
import { getPublicStoreCategoriesRoute, getPublicStoreProductsRoute, getPublicStoreRoute } from './config.js';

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

router.get('/:storeRef/categories', ...getPublicStoreCategoriesRoute, async (c) => {
  const { storeRef } = c.req.valid('param');
  const result = await getPublicStoreCategories(storeRef, c.req.valid('query'));
  if (!result) throw new HttpNotFound('Store not found');
  return c.json(result);
});

export default router;
