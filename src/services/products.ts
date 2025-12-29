import { HTTPException } from 'hono/http-exception';
import type { ProductWhereInput } from '../generated/prisma/models.js';
import { prisma } from '../lib/prisma.js';
import type { ProductCreate, ProductQuery } from '../schemas/products.js';

export const getAllProducts = async (storeId: string, query: ProductQuery) => {
  const { q, page = 1, limit = 10, categories, full, sort = 'asc', sortBy } = query;
  const where: ProductWhereInput = { storeId };

  if (q) {
    where.OR = [{ name: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } }];
  }

  if (categories) where.categories = { some: { id: { in: categories } } };
  const skip = (Number(page) - 1) * Number(limit);
  const take = Number(limit);

  const orderBy = sortBy ? { [sortBy]: sort } : undefined;

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      skip,
      take,
      orderBy,
      include: { store: full, creator: full, categories: true },
    }),
    prisma.product.count({ where }),
  ]);

  // TODO: refactor pagination response
  return {
    products,
    page,
    total,
    lastPage: Math.ceil(total / Number(limit)),
  };
};

export const getProductById = async (storeId: string, id: string) => {
  return prisma.product.findUnique({
    where: { storeId, id },
    include: { store: true, creator: true, categories: true },
  });
};

export const createProduct = async (productData: ProductCreate, userId: string, storeId: string) => {
  return prisma.product.create({
    data: { ...productData, storeId, creatorId: userId },
    include: { store: true, creator: true, categories: true },
  });
};

export const updateProduct = async (storeId: string, id: string, updateData: Partial<ProductCreate>) => {
  const product = await prisma.product.findUnique({ where: { storeId, id } });
  if (!product) throw new HTTPException(404, { message: 'Product not found' });
  if (product.storeId !== storeId) throw new HTTPException(403, { message: 'Product not found' });
  return prisma.product.update({ where: { id }, data: updateData });
};

export const deleteProduct = async (storeId: string, id: string) => {
  const product = await prisma.product.findUnique({ where: { storeId, id } });
  if (!product) throw new HTTPException(404, { message: 'Product not found' });
  if (product.storeId !== storeId) throw new HTTPException(403, { message: 'Product not found' });
  return prisma.product.delete({ where: { id } });
};
