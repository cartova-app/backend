import { prisma } from '../lib/prisma.js';
import type { StoreCreate, StoreUpdate } from '../schemas/stores.js';

// TODO: implement filters
export const getAllStores = async (organizationId: string) => {
  return await prisma.store.findMany({ where: { organizationId } });
};

export const getStoreById = async (id: string, organizationId: string) => {
  return await prisma.store.findUnique({ where: { id, organizationId } });
};

export const getStoreByDomain = async (domain: string, organizationId: string) => {
  return await prisma.store.findUnique({ where: { domain, organizationId } });
};

// TODO: handle database errors formatting
export const createStore = async (data: StoreCreate, organizationId: string) => {
  return await prisma.store.create({ data: { ...data, organizationId } });
};

export const updateStore = async (id: string, data: StoreUpdate, organizationId: string) => {
  return await prisma.store.update({ where: { id, organizationId }, data });
};

export const deleteStore = async (id: string, organizationId: string) => {
  return await prisma.store.delete({ where: { id, organizationId } });
};
