import { and, eq } from 'drizzle-orm';
import { HTTPException } from 'hono/http-exception';
import { db } from '../lib/db.js';
import { stores } from '../models/index.js';
import type { StoreCreate, StoresQuery, StoreUpdate } from '../schemas/stores.js';
import { CollectionQuery } from '../utils/collections.js';

export const getAllStores = async (organizationId: string, queryObject: StoresQuery) => {
  const { q, page = 1, limit = 10, sort = 'asc', sortBy = 'createdAt' } = queryObject;

  const query = new CollectionQuery(db.select().from(stores).$dynamic());

  return query
    .filter(stores.organizationId, organizationId)
    .search([stores.name, stores.description, stores.domain], q)
    .order(stores[sortBy], sort)
    .getPaginatedResult({ page, limit });
};

export const getStoreById = async (organizationId: string, storeId: string) => {
  return db.query.stores.findFirst({
    where: and(eq(stores.organizationId, organizationId), eq(stores.id, storeId)),
  });
};

export const getStoreByDomain = async (organizationId: string, domain: string) => {
  return db.query.stores.findFirst({
    where: and(eq(stores.organizationId, organizationId), eq(stores.domain, domain)),
  });
};

export const createStore = async (storeData: StoreCreate, organizationId: string) => {
  const [store] = await db
    .insert(stores)
    .values({ ...storeData, organizationId })
    .returning();

  return store;
};

export const updateStore = async (organizationId: string, storeId: string, updateData: StoreUpdate) => {
  const store = await getStoreById(organizationId, storeId);

  if (!store) throw new HTTPException(404, { message: 'Store not found' });

  const [updatedStore] = await db
    .update(stores)
    .set(updateData)
    .where(and(eq(stores.organizationId, organizationId), eq(stores.id, storeId)))
    .returning();

  return updatedStore;
};

export const deleteStore = async (organizationId: string, storeId: string) => {
  const store = await getStoreById(organizationId, storeId);
  if (!store) throw new HTTPException(404, { message: 'Store not found' });

  const [deletedStore] = await db
    .delete(stores)
    .where(and(eq(stores.organizationId, organizationId), eq(stores.id, storeId)))
    .returning();

  return deletedStore;
};
