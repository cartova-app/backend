import { z } from 'zod';
import { paginationQuerySchema } from './pagination.js';

export const PublicStoreRefParamsSchema = z.object({
  storeRef: z.string().min(1),
});

export const PublicStoreProductParamsSchema = PublicStoreRefParamsSchema.extend({
  productId: z.uuid(),
});

export const PublicStoreCategoryParamsSchema = PublicStoreRefParamsSchema.extend({
  categoryId: z.uuid(),
});

export const PublicStoreLogoSchema = z.object({
  key: z.string(),
  url: z.string(),
});

export const PublicStoreSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  domain: z.string().nullable(),
  description: z.string().nullable(),
  logo: PublicStoreLogoSchema.nullable(),
  theme: z.string(),
  type: z.string(),
  defaultCurrency: z.string(),
  allowedCurrencies: z.array(z.string()),
});

export const PublicStoreQuerySchema = z.object({}).extend(paginationQuerySchema.shape);

export type PublicStore = z.infer<typeof PublicStoreSchema>;
export type PublicStoreRefParams = z.infer<typeof PublicStoreRefParamsSchema>;
export type PublicStoreProductParams = z.infer<typeof PublicStoreProductParamsSchema>;
export type PublicStoreCategoryParams = z.infer<typeof PublicStoreCategoryParamsSchema>;
