import { describeRoute, resolver } from 'hono-openapi';
import { requiresRoles } from '../../../middlewares/auth.js';
import { validate } from '../../../middlewares/validate.js';
import { paginatedResultSchema } from '../../../schemas/pagination.js';
import {
  StoreCreateSchema,
  StoreIdParamsSchema,
  StoreSchema,
  StoresQuerySchema,
  StoreUpdateSchema,
} from '../../../schemas/stores.js';

export const getOrganizationStoresRoute = [
  describeRoute({
    tags: ['Stores'],
    summary: 'Get all stores for the organization',
    description: 'Retrieve the complete list of stores for the organization.',
    responses: {
      200: {
        description: 'List of all stores',
        content: {
          'application/json': { schema: resolver(paginatedResultSchema(StoreSchema)) },
        },
      },
    },
  }),
  validate('query', StoresQuerySchema),
] as const;

export const getStoreByIdRoute = [
  describeRoute({
    tags: ['Stores'],
    summary: 'Get a store by ID',
    description: 'Retrieve a store by its ID.',
    responses: {
      200: {
        description: 'Store details',
        content: {
          'application/json': { schema: resolver(StoreSchema) },
        },
      },
    },
  }),
  validate('param', StoreIdParamsSchema),
] as const;

export const createStoreRoute = [
  describeRoute({
    tags: ['Stores'],
    summary: 'Create a new store',
    description: 'Create a new store.',
    responses: {
      201: {
        description: 'Store created successfully',
        content: {
          'application/json': { schema: resolver(StoreSchema) },
        },
      },
    },
  }),
  requiresRoles(['admin', 'owner']),
  validate('json', StoreCreateSchema),
] as const;

export const updateStoreRoute = [
  describeRoute({
    tags: ['Stores'],
    summary: 'Update a store',
    description: 'Update a store.',
    responses: {
      200: {
        description: 'Store updated successfully',
        content: {
          'application/json': { schema: resolver(StoreSchema) },
        },
      },
    },
  }),
  requiresRoles(['admin', 'owner']),
  validate('param', StoreIdParamsSchema),
  validate('json', StoreUpdateSchema),
] as const;

export const deleteStoreRoute = [
  describeRoute({
    tags: ['Stores'],
    summary: 'Delete a store',
    description: 'Delete a store.',
    responses: {
      200: {
        description: 'Store deleted successfully',
        content: {
          'application/json': { schema: resolver(StoreSchema) },
        },
      },
    },
  }),
  requiresRoles(['admin', 'owner']),
  validate('param', StoreIdParamsSchema),
] as const;
