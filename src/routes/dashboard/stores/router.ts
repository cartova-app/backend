import { Hono } from 'hono';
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

const router = new Hono();

router.use(requiresSignedInUser, requiresActiveOrganization);

router.get('/', ...getOrganizationStoresRoute, async (c) => {
  const stores = await getAllStores(c.organizationId!, c.req.valid('query'));
  return c.json(stores);
});

router.get('/:storeId', ...getStoreByIdRoute, async (c) => {
  const { storeId } = c.req.valid('param');
  const store = await getStoreById(storeId, c.organizationId!);
  if (!store) throw new HTTPException(404, { message: 'Store not found' });
  return c.json(store);
});

router.post('/', ...createStoreRoute, async (c) => {
  const { domain } = c.req.valid('form');

  if (domain) {
    const existingStore = await getStoreByDomain(domain, c.organizationId!);
    if (existingStore) throw new HTTPException(400, { message: 'Store with this domain already exists' });
  }

  const store = await createStore(c.req.valid('form'), c.organizationId!);
  return c.json(store, 201);
});

router.put('/:storeId', ...updateStoreRoute, async (c) => {
  const { storeId } = c.req.valid('param');
  const store = await getStoreById(storeId, c.organizationId!);
  if (!store) throw new HTTPException(404, { message: 'Store not found' });
  const updatedStore = await updateStore(storeId, c.req.valid('form'), c.organizationId!);
  return c.json(updatedStore);
});

router.delete('/:storeId', ...deleteStoreRoute, async (c) => {
  const { storeId } = c.req.valid('param');
  const store = await getStoreById(storeId, c.organizationId!);
  if (!store) throw new HTTPException(404, { message: 'Store not found' });
  const deletedStore = await deleteStore(storeId, c.organizationId!);
  return c.json(deletedStore);
});

router.route('/:storeId/products', productsRoutes);

export default router;
