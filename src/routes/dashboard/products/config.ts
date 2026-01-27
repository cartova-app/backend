import { describeRoute, resolver } from 'hono-openapi';
import { validate } from '../../../middlewares/validate.js';
import { paginatedResultSchema } from '../../../schemas/pagination.js';
import {
  ProductCreateSchema,
  ProductIdParamsSchema,
  ProductQuerySchema,
  ProductSchema,
  ProductUpdateSchema,
  RemoveImageSchema,
} from '../../../schemas/products.js';
import { StoreIdParamsSchema } from '../../../schemas/stores.js';
import { uploadBodySchema } from '../../../schemas/upload.js';

export const getAllProductsRoute = [
  describeRoute({
    tags: ['Products'],
    summary: 'Get all store products',
    description: 'Retrieve the complete list of products available in the store.',
    responses: {
      200: {
        description: 'List of all store products',
        content: {
          'application/json': { schema: resolver(paginatedResultSchema(ProductSchema)) },
        },
      },
    },
  }),
  validate('query', ProductQuerySchema),
  validate('param', StoreIdParamsSchema),
] as const;

export const getProductByIdRoute = [
  describeRoute({
    tags: ['Products'],
    summary: 'Get product by ID',
    description: 'Retrieve details of a specific product using its id.',
    responses: {
      200: {
        description: 'Single product details',
        content: {
          'application/json': { schema: resolver(ProductSchema) },
        },
      },
    },
  }),
  validate('param', ProductIdParamsSchema),
] as const;

export const createProductRoute = [
  describeRoute({
    tags: ['Products'],
    summary: 'Create new product',
    description: 'Add a new product to the store with required details.',
    responses: {
      201: {
        description: 'New product created successfully',
        content: {
          'application/json': {
            schema: resolver(ProductSchema),
          },
        },
      },
    },
  }),
  validate('json', ProductCreateSchema),
  validate('param', StoreIdParamsSchema),
] as const;

export const updateProductRoute = [
  describeRoute({
    tags: ['Products'],
    summary: 'Update product',
    description: 'Update details of a specific product using its id.',
    responses: {
      201: {
        description: 'Product updated successfully',
        content: {
          'application/json': { schema: resolver(ProductSchema) },
        },
      },
    },
  }),
  validate('param', ProductIdParamsSchema),
  validate('json', ProductUpdateSchema),
] as const;

export const addProductImageRoute = [
  describeRoute({
    tags: ['Products'],
    summary: 'Add product image',
    description: 'Add an image to a specific product using its id.',
    responses: {
      200: {
        description: 'Product image added successfully',
        content: {
          'application/json': { schema: resolver(ProductSchema) },
        },
      },
    },
  }),
  validate('param', ProductIdParamsSchema),
  validate('form', uploadBodySchema),
] as const;

export const removeProductImageRoute = [
  describeRoute({
    tags: ['Products'],
    summary: 'Remove product image',
    description: 'Remove an image from a specific product using its id.',
    responses: {
      200: {
        description: 'Product image removed successfully',
        content: {
          'application/json': { schema: resolver(ProductSchema) },
        },
      },
    },
  }),
  validate('param', ProductIdParamsSchema),
  validate('json', RemoveImageSchema),
] as const;

export const deleteProductRoute = [
  describeRoute({
    tags: ['Products'],
    summary: 'Delete product',
    description: 'Delete a specific product using its id.',
    responses: {
      200: {
        description: 'Product deleted successfully',
        content: {
          'application/json': { schema: resolver(ProductSchema) },
        },
      },
    },
  }),
  validate('param', ProductIdParamsSchema),
] as const;
