import { OpenAPIHono } from '@hono/zod-openapi';
import { HTTPException } from 'hono/http-exception';
import { requiresActiveOrganization, requiresSignedInUser } from '../../../middlewares/auth.js';
import {
  createStore,
  deleteStore,
  getAllStores,
  getStoreByDomain,
  getStoreById,
  updateStore,
} from '../../../services/stores.js';
import productsRoutes from '../products/router.js';
import {
  createStoreRoute,
  deleteStoreRoute,
  getOrganizationStoresRoute,
  getStoreByIdRoute,
  updateStoreRoute,
} from './config.js';

const router = new OpenAPIHono().basePath('/api/dashboard/stores');

router.use(requiresSignedInUser, requiresActiveOrganization);

router.openapi(getOrganizationStoresRoute, async (c) => {
  const stores = await getAllStores(c.organizationId!, c.req.valid('query'));
  return c.jsonWithMeta<typeof getOrganizationStoresRoute>(stores);
});

router.openapi(getStoreByIdRoute, async (c) => {
  const { id } = c.req.valid('param');
  const store = await getStoreById(id, c.organizationId!);
  if (!store) throw new HTTPException(404, { message: 'Store not found' });
  return c.jsonWithMeta<typeof getStoreByIdRoute>(store);
});

router.openapi(createStoreRoute, async (c) => {
  const { domain } = c.req.valid('json');

  if (domain) {
    const existingStore = await getStoreByDomain(domain, c.organizationId!);
    if (existingStore) throw new HTTPException(400, { message: 'Store with this domain already exists' });
  }

  const store = await createStore(c.req.valid('json'), c.organizationId!);
  return c.jsonWithMeta<typeof createStoreRoute>(store, 201);
});

router.openapi(updateStoreRoute, async (c) => {
  const { id } = c.req.valid('param');
  const store = await getStoreById(id, c.organizationId!);
  if (!store) throw new HTTPException(404, { message: 'Store not found' });
  const updatedStore = await updateStore(id, c.req.valid('json'), c.organizationId!);
  return c.jsonWithMeta<typeof updateStoreRoute>(updatedStore);
});

router.openapi(deleteStoreRoute, async (c) => {
  const { id } = c.req.valid('param');
  const store = await getStoreById(id, c.organizationId!);
  if (!store) throw new HTTPException(404, { message: 'Store not found' });
  const deletedStore = await deleteStore(id, c.organizationId!);
  return c.jsonWithMeta<typeof deleteStoreRoute>(deletedStore);
});

router.route('/:storeId/products', productsRoutes);

export default router;
