import { describeRoute, resolver } from 'hono-openapi';
import { validate } from '../../../middlewares/validate.js';
import { PublicPaginatedCategoriesSchema, PublicCategoriesQuerySchema } from '../../../schemas/public-categories.js';
import { PublicPaginatedProductsSchema, PublicProductsQuerySchema } from '../../../schemas/public-products.js';
import { PublicStoreRefParamsSchema, PublicStoreSchema } from '../../../schemas/public-stores.js';

export const getPublicStoreRoute = [
  describeRoute({
    tags: ['Public Storefront'],
    summary: 'Get store by id or domain',
    description: 'Retrieve public store details by UUID id or domain.',
    responses: {
      200: {
        description: 'Public store details',
        content: {
          'application/json': { schema: resolver(PublicStoreSchema) },
        },
      },
    },
  }),
  validate('param', PublicStoreRefParamsSchema),
] as const;

export const getPublicStoreProductsRoute = [
  describeRoute({
    tags: ['Public Storefront'],
    summary: 'Get public store products',
    description: 'Retrieve visible products for a store with filters and pagination.',
    responses: {
      200: {
        description: 'Paginated public products',
        content: {
          'application/json': { schema: resolver(PublicPaginatedProductsSchema) },
        },
      },
    },
  }),
  validate('param', PublicStoreRefParamsSchema),
  validate('query', PublicProductsQuerySchema),
] as const;

export const getPublicStoreCategoriesRoute = [
  describeRoute({
    tags: ['Public Storefront'],
    summary: 'Get public store categories',
    description: 'Retrieve visible categories for a store with filters and pagination.',
    responses: {
      200: {
        description: 'Paginated public categories',
        content: {
          'application/json': { schema: resolver(PublicPaginatedCategoriesSchema) },
        },
      },
    },
  }),
  validate('param', PublicStoreRefParamsSchema),
  validate('query', PublicCategoriesQuerySchema),
] as const;
