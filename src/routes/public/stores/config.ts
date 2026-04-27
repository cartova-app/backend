import { describeRoute, resolver } from 'hono-openapi';
import { validate } from '../../../middlewares/validate.js';
import {
  PublicCategoryWithChildrenSchema,
  PublicPaginatedCategoriesSchema,
  PublicCategoriesQuerySchema,
} from '../../../schemas/public-categories.js';
import {
  PublicPaginatedProductsSchema,
  PublicProductSchema,
  PublicProductsQuerySchema,
} from '../../../schemas/public-products.js';
import {
  PublicStoreCategoryParamsSchema,
  PublicStoreProductParamsSchema,
  PublicStoreRefParamsSchema,
  PublicStoreSchema,
} from '../../../schemas/public-stores.js';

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

export const getPublicStoreProductByIdRoute = [
  describeRoute({
    tags: ['Public Storefront'],
    summary: 'Get one public store product',
    description: 'Retrieve one visible product by id for a store.',
    responses: {
      200: {
        description: 'Public product details',
        content: {
          'application/json': { schema: resolver(PublicProductSchema) },
        },
      },
    },
  }),
  validate('param', PublicStoreProductParamsSchema),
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

export const getPublicStoreCategoryWithChildrenRoute = [
  describeRoute({
    tags: ['Public Storefront'],
    summary: 'Get one public store category with children',
    description: 'Retrieve one visible category and its visible direct children for a store.',
    responses: {
      200: {
        description: 'Public category with children',
        content: {
          'application/json': { schema: resolver(PublicCategoryWithChildrenSchema) },
        },
      },
    },
  }),
  validate('param', PublicStoreCategoryParamsSchema),
] as const;
