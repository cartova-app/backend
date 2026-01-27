import { createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';
import { stores } from '../models/stores.js';
import { CurrencyCodeSchema } from './currencies.js';
import { paginationQuerySchema } from './pagination.js';

export const StoreSchema = createSelectSchema(stores, {
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const StoreCreateSchema = z.object({
  name: z.string().min(1),
  domain: z.string().min(1).optional(),
  description: z.string().optional(),
  theme: z.string().default('basic'),
  type: z.string().default('ecommerce'),
  defaultCurrency: CurrencyCodeSchema.default('EGP'),
  allowedCurrencies: z.array(CurrencyCodeSchema).default(['EGP']),
});

export const StoreUpdateSchema = StoreCreateSchema.partial().extend({
  defaultCurrency: CurrencyCodeSchema.optional(),
  allowedCurrencies: z.array(CurrencyCodeSchema).optional(),
});

export const StoreIdParamsSchema = z.object({ storeId: z.uuid() });
export const StoresQuerySchema = z
  .object({
    sort: z.enum(['asc', 'desc']).optional(),
    sortBy: z.enum(['name', 'createdAt', 'updatedAt']).optional(),
    q: z.string().optional(),
  })
  .extend(paginationQuerySchema.shape);

export type Store = z.infer<typeof StoreSchema>;
export type StoreCreate = z.infer<typeof StoreCreateSchema>;
export type StoreUpdate = z.infer<typeof StoreUpdateSchema>;
export type StoreIdParams = z.infer<typeof StoreIdParamsSchema>;
export type StoresQuery = z.infer<typeof StoresQuerySchema>;
