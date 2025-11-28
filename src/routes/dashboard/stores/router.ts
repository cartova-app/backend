import { OpenAPIHono } from '@hono/zod-openapi';
import { createStore, deleteStore, getAllStores, getStoreById, updateStore } from '../../../services/stores.js';
import {
  createStoreRoute,
  deleteStoreRoute,
  getOrganizationStoresRoute,
  getStoreByIdRoute,
  updateStoreRoute,
} from './config.js';

const app = new OpenAPIHono().basePath('/api/dashboard/stores');

app.openapi(getOrganizationStoresRoute, async (c) => {
  const stores = await getAllStores(c.organizationId);
  return c.jsonWithMeta<typeof getOrganizationStoresRoute>(stores);
});

app.openapi(getStoreByIdRoute, async (c) => {
  const { id } = c.req.valid('param');
  const store = await getStoreById(id);
  return c.jsonWithMeta<typeof getStoreByIdRoute>(store);
});

app.openapi(createStoreRoute, async (c) => {
  const store = await createStore(c.req.valid('json'), c.organizationId ?? '');
  return c.jsonWithMeta<typeof createStoreRoute>(store, 201);
});

app.openapi(updateStoreRoute, async (c) => {
  const { id } = c.req.valid('param');
  const store = await updateStore(id, c.req.valid('json'));
  return c.jsonWithMeta<typeof updateStoreRoute>(store);
});

app.openapi(deleteStoreRoute, async (c) => {
  const { id } = c.req.valid('param');
  const store = await deleteStore(id);
  return c.jsonWithMeta<typeof deleteStoreRoute>(store);
});

export default app;
