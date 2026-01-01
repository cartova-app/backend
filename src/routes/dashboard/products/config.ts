import { createRoute } from '@hono/zod-openapi';
import {
  ProductCreateSchema,
  ProductIdParamsSchema,
  ProductQuerySchema,
  ProductSchema,
  ProductStoreIdSchema,
  ProductsArraySchema,
  ProductUpdateSchema,
} from '../../../schemas/products.js';
import { createApiResponseSchema } from '../../../schemas/response.js';

export const getAllProductsRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Products'],
  summary: 'Get all products',
  description: 'Retrieve the complete list of products available in the dashboard.',
  request: {
    params: ProductStoreIdSchema,
    query: ProductQuerySchema,
  },
  responses: {
    200: {
      description: 'List of all products',
      content: {
        'application/json': {
          schema: createApiResponseSchema(ProductsArraySchema),
        },
      },
    },
  },
});

export const getProductByIdRoute = createRoute({
  method: 'get',
  path: '/{id}',
  tags: ['Products'],
  summary: 'Get product by ID',
  description: 'Retrieve details of a specific product using its UUID.',
  request: {
    params: ProductIdParamsSchema,
  },
  responses: {
    200: {
      description: 'Single product details',
      content: {
        'application/json': {
          schema: createApiResponseSchema(ProductSchema),
        },
      },
    },
  },
});

export const createProductRoute = createRoute({
  method: 'post',
  path: '/',
  tags: ['Products'],
  summary: 'Create new product',
  description: 'Add a new product to the dashboard with required details.',
  request: {
    params: ProductStoreIdSchema,
    body: {
      content: {
        'multipart/form-data': {
          schema: ProductCreateSchema,
        },
      },
      required: true,
    },
  },
  responses: {
    201: {
      description: 'New product created successfully',
      content: {
        'application/json': {
          schema: createApiResponseSchema(ProductSchema),
        },
      },
    },
  },
});

export const updateProductRoute = createRoute({
  method: 'put',
  path: '/{id}',
  tags: ['Products'],
  summary: 'Update product',
  description: 'Update details of a specific product using its UUID.',
  request: {
    params: ProductIdParamsSchema,
    body: {
      content: {
        'multipart/form-data': {
          schema: ProductUpdateSchema,
        },
      },
      required: true,
    },
  },
  responses: {
    201: {
      description: 'Product updated successfully',
      content: {
        'application/json': {
          schema: createApiResponseSchema(ProductSchema),
        },
      },
    },
  },
});

export const deleteProductRoute = createRoute({
  method: 'delete',
  path: '/{id}',
  tags: ['Products'],
  summary: 'Delete product',
  description: 'Delete a specific product using its UUID.',
  request: {
    params: ProductIdParamsSchema,
  },
  responses: {
    200: {
      description: 'Product deleted successfully',
      content: {
        'application/json': {
          schema: createApiResponseSchema(ProductSchema),
        },
      },
    },
  },
});
