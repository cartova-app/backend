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
})
  .extend({
    description: z.string().optional(),
  })
  .openapi('ProductCreate');

export const ProductStoreIdSchema = z.object({
  storeId: z.string(),
});

export const ProductIdParamsSchema = z.object({
  storeId: z.string(),
  id: z.string(),
});

export const ProductQuerySchema = z
  .object({
    q: z.string().optional(),
    page: z.string().min(1).default('1').optional(),
    limit: z.string().min(1).max(100).default('10').optional(),
    categories: z.array(z.string()).optional(),
    full: z.boolean().optional().default(true), // include store, creator
    sort: z.enum(['asc', 'desc']).optional(),
    sortBy: z.enum(['name', 'price', 'createdAt', 'updatedAt']).optional(),
  })
  .openapi('ProductQuery');

export const ProductUpdateSchema = ProductCreateSchema.partial().openapi('ProductUpdate');

export const ProductsArraySchema = z.array(ProductSchema).openapi('ProductsArray');

export type Product = z.infer<typeof ProductSchema>;
export type ProductCreate = z.infer<typeof ProductCreateSchema>;
export type ProductStoreId = z.infer<typeof ProductStoreIdSchema>;
export type ProductIdParams = z.infer<typeof ProductIdParamsSchema>;
export type ProductQuery = z.infer<typeof ProductQuerySchema>;
export type ProductUpdate = z.infer<typeof ProductUpdateSchema>;
export type ProductsArray = z.infer<typeof ProductsArraySchema>;
