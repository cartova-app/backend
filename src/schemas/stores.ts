import { z } from 'zod';
import { StoreSchema } from '../generated/zod/schemas/index.js';

export const StoreCreateSchema = StoreSchema.omit({
  id: true,
  organizationId: true,
  createdAt: true,
  updatedAt: true,
}).openapi('StoreCreate');

export const StoreUpdateSchema = StoreSchema.omit({ id: true, organizationId: true, createdAt: true, updatedAt: true })
  .partial()
  .openapi('StoreUpdate');

export const StoresArraySchema = z.array(StoreSchema).openapi('StoresArray');

export const StoreIdSchema = StoreSchema.pick({ id: true }).openapi('StoreId');

export type Store = z.infer<typeof StoreSchema>;
export type StoreCreate = z.infer<typeof StoreCreateSchema>;
export type StoreUpdate = z.infer<typeof StoreUpdateSchema>;
export type StoresArray = z.infer<typeof StoresArraySchema>;
export type StoreId = z.infer<typeof StoreIdSchema>;
