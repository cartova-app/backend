import { prisma } from '../lib/prisma.js';
import type { StoreCreate, StoreUpdate } from '../schemas/stores.js';

// TODO: implement filters
export const getAllStores = async (organizationId: string | null) => {
  return await prisma.store.findMany({ where: { organizationId: organizationId ?? undefined } });
};

export const getStoreById = async (id: string) => {
  return await prisma.store.findUnique({ where: { id } });
};

// TODO: handle database errors formatting
export const createStore = async (data: StoreCreate, organizationId: string) => {
  return await prisma.store.create({ data: { ...data, organizationId } });
};

export const updateStore = async (id: string, data: StoreUpdate) => {
  return await prisma.store.update({ where: { id }, data });
};

export const deleteStore = async (id: string) => {
  return await prisma.store.delete({ where: { id } });
};
