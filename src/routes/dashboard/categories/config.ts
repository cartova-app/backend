import { describeRoute, resolver } from 'hono-openapi';
import z from 'zod';
import { validate } from '../../../middlewares/validate.js';
import {
  CategoryCreateSchema,
  CategoryIdParamsSchema,
  CategoryQuerySchema,
  CategorySchema,
  CategorySlugParamsSchema,
  CategoryUpdateSchema,
} from '../../../schemas/categories.js';
import { paginatedResultSchema } from '../../../schemas/pagination.js';
import { StoreIdParamsSchema } from '../../../schemas/stores.js';
import { uploadBodySchema } from '../../../schemas/upload.js';

export const getAllCategoriesRoute = [
  describeRoute({
    tags: ['Categories'],
    summary: 'Get all store categories',
    description: 'Retrieve the complete list of categories available in the store.',
    responses: {
      200: {
        description: 'List of all store categories',
        content: {
          'application/json': { schema: resolver(paginatedResultSchema(CategorySchema)) },
        },
      },
    },
  }),
  validate('query', CategoryQuerySchema),
  validate('param', StoreIdParamsSchema),
] as const;

export const getCategoryByIdRoute = [
  describeRoute({
    tags: ['Categories'],
    summary: 'Get category by ID',
    description: 'Retrieve details of a specific category using its id.',
    responses: {
      200: {
        description: 'Single category details',
        content: {
          'application/json': { schema: resolver(CategorySchema) },
        },
      },
    },
  }),
  validate('param', CategoryIdParamsSchema),
] as const;

export const getCategoryBySlugRoute = [
  describeRoute({
    tags: ['Categories'],
    summary: 'Get category by slug',
    description: 'Retrieve details of a specific category using its slug.',
    responses: {
      200: {
        description: 'Single category details',
        content: {
          'application/json': { schema: resolver(CategorySchema) },
        },
      },
    },
  }),
  validate('param', CategorySlugParamsSchema),
] as const;

export const createCategoryRoute = [
  describeRoute({
    tags: ['Categories'],
    summary: 'Create new category',
    description: 'Add a new category to the store with required details.',
    responses: {
      201: {
        description: 'New category created successfully',
        content: {
          'application/json': {
            schema: resolver(CategorySchema),
          },
        },
      },
    },
  }),
  validate('json', CategoryCreateSchema),
  validate('param', StoreIdParamsSchema),
] as const;

export const updateCategoryRoute = [
  describeRoute({
    tags: ['Categories'],
    summary: 'Update category',
    description: 'Update details of a specific category using its id.',
    responses: {
      200: {
        description: 'Category updated successfully',
        content: {
          'application/json': { schema: resolver(CategorySchema) },
        },
      },
    },
  }),
  validate('param', CategoryIdParamsSchema),
  validate('json', CategoryUpdateSchema),
] as const;

export const updateCategoryBySlugRoute = [
  describeRoute({
    tags: ['Categories'],
    summary: 'Update category by slug',
    description: 'Update details of a specific category using its slug.',
    responses: {
      200: {
        description: 'Category updated successfully',
        content: {
          'application/json': { schema: resolver(CategorySchema) },
        },
      },
    },
  }),
  validate('param', CategorySlugParamsSchema),
  validate('json', CategoryUpdateSchema),
] as const;

export const updateCategoryIconRoute = [
  describeRoute({
    tags: ['Categories'],
    summary: 'Update category icon',
    description: 'Update the icon of a specific category using its id.',
    responses: {
      200: {
        description: 'Category icon updated successfully',
        content: {
          'application/json': { schema: resolver(CategorySchema) },
        },
      },
    },
  }),
  validate('param', CategoryIdParamsSchema),
  validate('form', uploadBodySchema),
] as const;

export const updateCategoryIconBySlugRoute = [
  describeRoute({
    tags: ['Categories'],
    summary: 'Update category icon by slug',
    description: 'Update the icon of a specific category using its slug.',
    responses: {
      200: {
        description: 'Category icon updated successfully',
        content: {
          'application/json': { schema: resolver(CategorySchema) },
        },
      },
    },
  }),
  validate('param', CategorySlugParamsSchema),
  validate('form', uploadBodySchema),
] as const;

export const deleteCategoryIconRoute = [
  describeRoute({
    tags: ['Categories'],
    summary: 'Delete category icon',
    description: 'Delete the icon of a specific category using its id.',
    responses: {
      200: {
        description: 'Category icon deleted successfully',
        content: {
          'application/json': { schema: resolver(CategorySchema) },
        },
      },
    },
  }),
  validate('param', CategoryIdParamsSchema),
] as const;

export const deleteCategoryIconBySlugRoute = [
  describeRoute({
    tags: ['Categories'],
    summary: 'Delete category icon by slug',
    description: 'Delete the icon of a specific category using its slug.',
    responses: {
      200: {
        description: 'Category icon deleted successfully',
        content: {
          'application/json': { schema: resolver(CategorySchema) },
        },
      },
    },
  }),
  validate('param', CategorySlugParamsSchema),
] as const;

export const deleteCategoryRoute = [
  describeRoute({
    tags: ['Categories'],
    summary: 'Delete category',
    description: 'Delete a specific category using its id.',
    responses: {
      200: {
        description: 'Category deleted successfully',
        content: {
          'application/json': { schema: resolver(CategorySchema) },
        },
      },
    },
  }),
  validate('param', CategoryIdParamsSchema),
] as const;

export const deleteCategoryBySlugRoute = [
  describeRoute({
    tags: ['Categories'],
    summary: 'Delete category by slug',
    description: 'Delete a specific category using its slug.',
    responses: {
      200: {
        description: 'Category deleted successfully',
        content: {
          'application/json': { schema: resolver(CategorySchema) },
        },
      },
    },
  }),
  validate('param', CategorySlugParamsSchema),
] as const;

export const isCategoryNameAvailableRoute = [
  describeRoute({
    tags: ['Categories'],
    summary: 'Check if category name is available',
    description: 'Check if a category name is available in the store.',
    responses: {
      200: {
        description: 'Category name is available',
        content: {
          'application/json': { schema: resolver(z.boolean()) },
        },
      },
    },
  }),
  validate('param', StoreIdParamsSchema),
  validate('query', z.object({ name: z.string().min(2, 'Name is required') })),
] as const;
