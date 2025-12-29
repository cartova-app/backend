import { z } from 'zod';
import { StoreSchema } from '../generated/zod/schemas/index.js';
import { CurrencyCodeSchema } from './currencies.js';

export const StoreCreateSchema = StoreSchema.omit({
  id: true,
  organizationId: true,
  createdAt: true,
  updatedAt: true,
})
  .extend({
    defaultCurrency: CurrencyCodeSchema.default('EGP'),
    allowedCurrencies: z.array(CurrencyCodeSchema).default(['EGP']),
  })
  .openapi('StoreCreate');

export const StoreUpdateSchema = StoreSchema.omit({ id: true, organizationId: true, createdAt: true, updatedAt: true })
  .partial()
  .extend({
    defaultCurrency: CurrencyCodeSchema.optional(),
    allowedCurrencies: z.array(CurrencyCodeSchema).optional(),
  })
  .openapi('StoreUpdate');

export const StoresArraySchema = z.array(StoreSchema).openapi('StoresArray');

export const StoreIdSchema = StoreSchema.pick({ id: true }).openapi('StoreId');

export const StoresQuerySchema = z
  .object({
    page: z.string().min(1).default('1').optional(),
    limit: z.string().min(1).max(100).default('10').optional(),
    sort: z.enum(['asc', 'desc']).optional(),
    sortBy: z.enum(['name', 'createdAt', 'updatedAt']).optional(),
    q: z.string().optional(),
  })
  .openapi('StoresQuery');

export type Store = z.infer<typeof StoreSchema>;
export type StoreCreate = z.infer<typeof StoreCreateSchema>;
export type StoreUpdate = z.infer<typeof StoreUpdateSchema>;
export type StoresArray = z.infer<typeof StoresArraySchema>;
export type StoreId = z.infer<typeof StoreIdSchema>;
export type StoresQuery = z.infer<typeof StoresQuerySchema>;
