import { z } from 'zod';
import { paginatedResultSchema, paginationQuerySchema } from './pagination.js';

export const PublicCategoryIconSchema = z.object({
  key: z.string(),
  url: z.string(),
});

export const PublicCategorySchema = z.object({
  id: z.uuid(),
  name: z.string(),
  slug: z.string(),
  description: z.string().nullable(),
  icon: PublicCategoryIconSchema.nullable(),
  isMain: z.boolean(),
  parentId: z.uuid().nullable(),
  visible: z.boolean(),
});

export const PublicCategoryWithChildrenSchema = PublicCategorySchema.extend({
  children: z.array(PublicCategorySchema),
});

export const PublicCategoriesQuerySchema = z
  .object({
    q: z.string().optional(),
    sort: z.enum(['asc', 'desc']).optional(),
    sortBy: z.enum(['name', 'createdAt', 'updatedAt']).optional(),
    isMain: z
      .enum(['true', 'false'])
      .transform((value) => value === 'true')
      .optional(),
    parentId: z.union([z.uuid(), z.literal('null')]).optional(),
  })
  .extend({
    ...paginationQuerySchema.shape,
    limit: z.coerce.number().min(1).max(100).default(10),
  });

export const PublicPaginatedCategoriesSchema = paginatedResultSchema(PublicCategorySchema);

export type PublicCategory = z.infer<typeof PublicCategorySchema>;
export type PublicCategoriesQuery = z.infer<typeof PublicCategoriesQuerySchema>;
export type PublicCategoryWithChildren = z.infer<typeof PublicCategoryWithChildrenSchema>;
