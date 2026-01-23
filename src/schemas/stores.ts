import { createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';
import { stores } from '../models/stores.js';
import { CurrencyCodeSchema } from './currencies.js';

export const StoreSchema = createSelectSchema(stores, {
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const StoreCreateSchema = StoreSchema.omit({
  id: true,
  organizationId: true,
  createdAt: true,
  updatedAt: true,
});

export const StoreUpdateSchema = StoreSchema.omit({ id: true, organizationId: true, createdAt: true, updatedAt: true })
  .partial()
  .extend({
    defaultCurrency: CurrencyCodeSchema.optional(),
    allowedCurrencies: z.array(CurrencyCodeSchema).optional(),
  });

export const StoresArraySchema = z.array(StoreSchema);
export const StoreIdParamsSchema = z.object({ storeId: z.uuid() });
export const StoresQuerySchema = z.object({
  page: z.string().min(1).default('1').optional(),
  limit: z.string().min(1).max(100).default('10').optional(),
  sort: z.enum(['asc', 'desc']).optional(),
  sortBy: z.enum(['name', 'createdAt', 'updatedAt']).optional(),
  q: z.string().optional(),
});

export type Store = z.infer<typeof StoreSchema>;
export type StoreCreate = z.infer<typeof StoreCreateSchema>;
export type StoreUpdate = z.infer<typeof StoreUpdateSchema>;
export type StoresArray = z.infer<typeof StoresArraySchema>;
export type StoreIdParams = z.infer<typeof StoreIdParamsSchema>;
export type StoresQuery = z.infer<typeof StoresQuerySchema>;
