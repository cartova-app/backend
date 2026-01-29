import { createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';
import { categories } from '../models/categories.js';
import { paginationQuerySchema } from './pagination.js';
import { StoreIdParamsSchema } from './stores.js';

export const CategorySchema = createSelectSchema(categories, {
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const CategoryCreateSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  description: z.string(),
  icon: z.string(),
  visible: z.boolean().optional(),
  isMain: z.boolean().optional(),
});

export const CategoryUpdateSchema = CategoryCreateSchema.partial();

export const CategoryIdParamsSchema = StoreIdParamsSchema.extend({ categoryId: z.uuid() });

export const CategorySlugParamsSchema = StoreIdParamsSchema.extend({ categorySlug: z.string() });

export const CategoryQuerySchema = z
  .object({
    sort: z.enum(['asc', 'desc']).optional(),
    sortBy: z.enum(['name', 'createdAt', 'updatedAt']).optional(),
    q: z.string().optional(),
  })
  .extend(paginationQuerySchema.shape);

export type Category = z.infer<typeof CategorySchema>;
export type CategoryCreate = z.infer<typeof CategoryCreateSchema>;
export type CategoryUpdate = z.infer<typeof CategoryUpdateSchema>;
export type CategoryIdParams = z.infer<typeof CategoryIdParamsSchema>;
export type CategorySlugParams = z.infer<typeof CategorySlugParamsSchema>;
export type CategoryQuery = z.infer<typeof CategoryQuerySchema>;
