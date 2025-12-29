import type { StoreWhereInput } from '../generated/prisma/models.js';
import { prisma } from '../lib/prisma.js';
import type { StoreCreate, StoresQuery, StoreUpdate } from '../schemas/stores.js';

export const getAllStores = async (organizationId: string, query: StoresQuery) => {
  const { page = 1, limit = 10, sort = 'asc', sortBy, q } = query;
  const where: StoreWhereInput = { organizationId };
  if (q) {
    where.OR = [
      { name: { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
      { domain: { contains: q, mode: 'insensitive' } },
    ];
  }

  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);
  const orderBy = sortBy ? { [sortBy]: sort } : undefined;
  const [stores, total] = await Promise.all([
    prisma.store.findMany({ where, skip, take, orderBy }),
    prisma.store.count({ where }),
  ]);

  // TODO: refactor pagination response
  return {
    stores,
    page,
    total,
    lastPage: Math.ceil(total / Number(limit)),
  };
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
