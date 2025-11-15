import { z } from '@hono/zod-openapi';
import { ProductModelSchema } from '../generated/zod/schemas/index.js';

export const ProductSchema = ProductModelSchema.openapi('Product');

export const CreateProductSchema = ProductSchema.omit({
  id: true,
  storeId: true,
  creatorId: true,
  createdAt: true,
  updatedAt: true,
  creator: true,
  store: true,
}).openapi('CreateProduct');

export const ProductIdSchema = ProductSchema.pick({ id: true }).openapi('ProductId');

export const ProductsArraySchema = z.array(ProductSchema).openapi('ProductsArray');

export type Product = z.infer<typeof ProductSchema>;
export type CreateProduct = z.infer<typeof CreateProductSchema>;
export type ProductId = z.infer<typeof ProductIdSchema>;
export type ProductsArray = z.infer<typeof ProductsArraySchema>;
