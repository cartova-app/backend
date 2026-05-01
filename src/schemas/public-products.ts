import { z } from 'zod';
import { paginatedResultSchema, paginationQuerySchema } from './pagination.js';
import { PublicCategorySchema } from './public-categories.js';

export const PublicProductImageSchema = z.object({
  key: z.string(),
  url: z.string(),
});

export const PublicProductSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string().nullable(),
  price: z.number(),
  quantity: z.number(),
  visible: z.boolean(),
  images: z.array(PublicProductImageSchema),
  categories: z.array(PublicCategorySchema),
});

export const PublicProductsQuerySchema = z
  .object({
    q: z.string().optional(),
    categories: z
      .string()
      .transform((value) => value.split(',').filter(Boolean))
      .pipe(z.array(z.uuid()))
      .optional(),
    sort: z.enum(['asc', 'desc']).optional(),
    sortBy: z.enum(['name', 'price', 'createdAt', 'updatedAt']).optional(),
    minPrice: z.coerce.number().min(0).optional(),
    maxPrice: z.coerce.number().min(0).optional(),
    inStock: z
      .enum(['true', 'false'])
      .transform((value) => value === 'true')
      .optional(),
  })
  .extend({
    ...paginationQuerySchema.shape,
    limit: z.coerce.number().min(1).max(100).default(10),
  });

export const PublicPaginatedProductsSchema = paginatedResultSchema(PublicProductSchema);

export type PublicProduct = z.infer<typeof PublicProductSchema>;
export type PublicProductsQuery = z.infer<typeof PublicProductsQuerySchema>;
