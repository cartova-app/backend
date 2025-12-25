import { HTTPException } from 'hono/http-exception';
import { prisma } from '../lib/prisma.js';
import type { ProductCreate } from '../schemas/products.js';

export const getAllProducts = async (storeId: string) => {
  return prisma.product.findMany({
    where: { storeId },
    include: { store: true, creator: true, categories: true },
  });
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
