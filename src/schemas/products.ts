import { z } from '@hono/zod-openapi';
import { ProductModelSchema } from '../generated/zod/schemas/index.js';

export const ProductSchema = ProductModelSchema.omit({ store: true }).openapi('Product');

export const ProductCreateSchema = ProductSchema.omit({
  id: true,
  storeId: true,
  creatorId: true,
  createdAt: true,
  updatedAt: true,
  creator: true,
  categories: true,
}).openapi('ProductCreate');

export const ProductStoreIdSchema = z.object({
  storeId: z.string(),
});

export const ProductIdParamsSchema = z.object({
  storeId: z.string(),
  id: z.string(),
});

export const ProductUpdateSchema = ProductCreateSchema.partial().openapi('ProductUpdate');

export const ProductsArraySchema = z.array(ProductSchema).openapi('ProductsArray');

export type Product = z.infer<typeof ProductSchema>;
export type ProductCreate = z.infer<typeof ProductCreateSchema>;
export type ProductStoreId = z.infer<typeof ProductStoreIdSchema>;
export type ProductIdParams = z.infer<typeof ProductIdParamsSchema>;
export type ProductUpdate = z.infer<typeof ProductUpdateSchema>;
export type ProductsArray = z.infer<typeof ProductsArraySchema>;
