import { createSelectSchema } from 'drizzle-zod';
import { describeRoute, resolver, validator } from 'hono-openapi';

export const getAllProductsRoute = [
  describeRoute({
    tags: ['Products'],
    summary: 'Get all products',
    description: 'Retrieve the complete list of products available in the dashboard.',
    responses: {
      200: {
        description: 'List of all products',
        content: {
          'application/json': {
            schema: resolver(),
          },
        },
      },
    },
  }),
  validator('query', ProductQuerySchema),
  validator('param', ProductStoreIdSchema),
];

export const getProductByIdRoute = describeRoute({
  tags: ['Products'],
  summary: 'Get product by ID',
  description: 'Retrieve details of a specific product using its UUID.',
  responses: {
    200: {
      description: 'Single product details',
      content: {
        'application/json': {
          schema: resolver(ProductSchema),
        },
      },
    },
  },
});

export const createProductRoute = describeRoute({
  tags: ['Products'],
  summary: 'Create new product',
  description: 'Add a new product to the dashboard with required details.',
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
});

export const updateProductRoute = describeRoute({
  tags: ['Products'],
  summary: 'Update product',
  description: 'Update details of a specific product using its UUID.',
  responses: {
    201: {
      description: 'Product updated successfully',
      content: {
        'application/json': {
          schema: resolver(ProductSchema),
        },
      },
    },
  },
});

export const deleteProductRoute = describeRoute({
  tags: ['Products'],
  summary: 'Delete product',
  description: 'Delete a specific product using its UUID.',
  responses: {
    200: {
      description: 'Product deleted successfully',
      content: {
        'application/json': {
          schema: resolver(ProductSchema),
        },
      },
    },
  },
});
