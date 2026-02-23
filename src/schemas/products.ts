import { createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';
import { products } from '../models/products.js';
import type { Category } from './categories.js';
import { paginationQuerySchema } from './pagination.js';
import { StoreIdParamsSchema } from './stores.js';

export const ProductSchema = createSelectSchema(products, {
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const ProductCreateSchema = z.object({
  name: z.string(),
  description: z.string().optional(),
  price: z.number().min(0),
  quantity: z.number().min(0),
  categories: z.array(z.string()).optional(),
});

export const ProductUpdateSchema = ProductCreateSchema.partial();

export const ProductIdParamsSchema = StoreIdParamsSchema.extend({ productId: z.uuid() });

export const ProductQuerySchema = z
  .object({
    q: z.string().optional(),
    categories: z
      .string()
      .transform((val) => val.split(','))
      .pipe(z.array(z.uuid()))
      .optional(),
    sort: z.enum(['asc', 'desc']).optional(),
    sortBy: z.enum(['name', 'price', 'createdAt', 'updatedAt']).optional(),
  })
  .extend(paginationQuerySchema.shape);

export const RemoveImageSchema = z.object({ imageKey: z.string() });

export type Product = z.infer<typeof ProductSchema>;
export type ProductCreate = z.infer<typeof ProductCreateSchema>;
export type ProductIdParams = z.infer<typeof ProductIdParamsSchema>;
export type ProductQuery = z.infer<typeof ProductQuerySchema>;
export type ProductUpdate = z.infer<typeof ProductUpdateSchema>;
