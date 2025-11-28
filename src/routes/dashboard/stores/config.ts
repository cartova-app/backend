import { createRoute } from '@hono/zod-openapi';
import { StoreSchema } from '../../../generated/zod/schemas/index.js';
import { requireSignedInUser, requiresRoles } from '../../../middlewares/auth.js';
import { createApiResponseSchema } from '../../../schemas/response.js';
import { StoreCreateSchema, StoreIdSchema, StoresArraySchema, StoreUpdateSchema } from '../../../schemas/stores.js';

export const getOrganizationStoresRoute = createRoute({
  middleware: [requireSignedInUser],
  method: 'get',
  path: '/',
  tags: ['Stores'],
  summary: 'Get all stores for the organization',
  description: 'Retrieve the complete list of stores for the organization.',
  responses: {
    200: {
      description: 'List of all stores',
      content: {
        'application/json': {
          schema: createApiResponseSchema(StoresArraySchema),
        },
      },
    },
  },
});

export const getStoreByIdRoute = createRoute({
  middleware: [requireSignedInUser],
  method: 'get',
  path: '/{id}',
  tags: ['Stores'],
  summary: 'Get a store by ID',
  description: 'Retrieve a store by its ID.',
  request: {
    params: StoreIdSchema,
  },
  responses: {
    200: {
      description: 'Store details',
      content: {
        'application/json': {
          schema: createApiResponseSchema(StoreSchema),
        },
      },
    },
  },
});

export const createStoreRoute = createRoute({
  middleware: [requiresRoles(['admin', 'owner'])],
  method: 'post',
  path: '/',
  tags: ['Stores'],
  summary: 'Create a new store',
  description: 'Create a new store.',
  request: {
    body: {
      content: {
        'application/json': {
          schema: StoreCreateSchema,
        },
      },
      required: true,
    },
  },
  responses: {
    201: {
      description: 'Store created successfully',
      content: {
        'application/json': {
          schema: createApiResponseSchema(StoreSchema),
        },
      },
    },
  },
});

export const updateStoreRoute = createRoute({
  middleware: [requiresRoles(['admin', 'owner'])],
  method: 'put',
  path: '/{id}',
  tags: ['Stores'],
  summary: 'Update a store',
  description: 'Update a store.',
  request: {
    params: StoreIdSchema,
    body: {
      content: {
        'application/json': {
          schema: StoreUpdateSchema,
        },
      },
      required: true,
    },
  },
  responses: {
    200: {
      description: 'Store updated successfully',
      content: {
        'application/json': {
          schema: createApiResponseSchema(StoreSchema),
        },
      },
    },
  },
});

export const deleteStoreRoute = createRoute({
  middleware: [requiresRoles(['admin', 'owner'])],
  method: 'delete',
  path: '/{id}',
  tags: ['Stores'],
  summary: 'Delete a store',
  description: 'Delete a store.',
  request: {
    params: StoreIdSchema,
  },
  responses: {
    200: {
      description: 'Store deleted successfully',
      content: {
        'application/json': {
          schema: createApiResponseSchema(StoreSchema),
        },
      },
    },
  },
});
