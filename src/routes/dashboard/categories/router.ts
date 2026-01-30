import { HttpNotFound } from '@httpx/exception';
import { Hono } from 'hono';
import slugify from 'slug';
import { validateImage } from '../../../lib/file-type.js';
import { requiresStoreAccess } from '../../../middlewares/auth.js';
import {
  createCategory,
  deleteCategory,
  deleteCategoryBySlug,
  deleteCategoryIcon,
  deleteCategoryIconBySlug,
  getAllCategories,
  getCategoryById,
  getCategoryBySlug,
  updateCategory,
  updateCategoryBySlug,
  updateCategoryIcon,
  updateCategoryIconBySlug,
} from '../../../services/categories.js';
import { saveImageToStorage } from '../../../services/storage.js';
import {
  createCategoryRoute,
  deleteCategoryBySlugRoute,
  deleteCategoryIconBySlugRoute,
  deleteCategoryIconRoute,
  deleteCategoryRoute,
  getAllCategoriesRoute,
  getCategoryByIdRoute,
  getCategoryBySlugRoute,
  isCategoryNameAvailableRoute,
  updateCategoryBySlugRoute,
  updateCategoryIconBySlugRoute,
  updateCategoryIconRoute,
  updateCategoryRoute,
} from './config.js';

const router = new Hono();

router.use(requiresStoreAccess);

router.get('/', ...getAllCategoriesRoute, async (c) => {
  const { storeId } = c.req.valid('param');
  const categories = await getAllCategories(storeId, c.req.valid('query'));
  return c.json(categories);
});

router.post('/', ...createCategoryRoute, async (c) => {
  const { storeId } = c.req.valid('param');
  const body = c.req.valid('json');

  const newCategory = await createCategory(body, c.user!.id, storeId);
  return c.json(newCategory, 201);
});

// Slug-based routes
router.get('/slug/:categorySlug', ...getCategoryBySlugRoute, async (c) => {
  const { storeId, categorySlug } = c.req.valid('param');

  const category = await getCategoryBySlug(storeId, categorySlug);
  if (!category) {
    throw new HttpNotFound('Category not found');
  }

  return c.json(category);
});

router.put('/slug/:categorySlug', ...updateCategoryBySlugRoute, async (c) => {
  const { storeId, categorySlug } = c.req.valid('param');
  const body = c.req.valid('json');

  const updatedCategory = await updateCategoryBySlug(storeId, categorySlug, body);
  return c.json(updatedCategory);
});

router.put('/slug/:categorySlug/icon', ...updateCategoryIconBySlugRoute, async (c) => {
  const { storeId, categorySlug } = c.req.valid('param');
  const { file } = c.req.valid('form');

  await validateImage(file);

  const fileName = await saveImageToStorage(file);

  const updatedCategory = await updateCategoryIconBySlug(storeId, categorySlug, fileName);
  return c.json(updatedCategory);
});

router.delete('/slug/:categorySlug/icon', ...deleteCategoryIconBySlugRoute, async (c) => {
  const { storeId, categorySlug } = c.req.valid('param');

  const updatedCategory = await deleteCategoryIconBySlug(storeId, categorySlug);
  return c.json(updatedCategory);
});

router.delete('/slug/:categorySlug', ...deleteCategoryBySlugRoute, async (c) => {
  const { storeId, categorySlug } = c.req.valid('param');
  const deletedCategory = await deleteCategoryBySlug(storeId, categorySlug);
  return c.json(deletedCategory);
});

router.get('/is-name-available', ...isCategoryNameAvailableRoute, async (c) => {
  const { storeId } = c.req.valid('param');
  const { name } = c.req.valid('query');
  const category = await getCategoryBySlug(storeId, slugify(name));
  return c.json(!category);
});

// ID-based routes
router.get('/:categoryId', ...getCategoryByIdRoute, async (c) => {
  const { storeId, categoryId } = c.req.valid('param');

  const category = await getCategoryById(storeId, categoryId);
  if (!category) {
    throw new HttpNotFound('Category not found');
  }

  return c.json(category);
});

router.put('/:categoryId', ...updateCategoryRoute, async (c) => {
  const { storeId, categoryId } = c.req.valid('param');
  const body = c.req.valid('json');

  const updatedCategory = await updateCategory(storeId, categoryId, body);
  return c.json(updatedCategory);
});

router.put('/:categoryId/icon', ...updateCategoryIconRoute, async (c) => {
  const { storeId, categoryId } = c.req.valid('param');
  const { file } = c.req.valid('form');

  await validateImage(file);

  const fileName = await saveImageToStorage(file);

  const updatedCategory = await updateCategoryIcon(storeId, categoryId, fileName);
  return c.json(updatedCategory);
});

router.delete('/:categoryId/icon', ...deleteCategoryIconRoute, async (c) => {
  const { storeId, categoryId } = c.req.valid('param');

  const updatedCategory = await deleteCategoryIcon(storeId, categoryId);
  return c.json(updatedCategory);
});

router.delete('/:categoryId', ...deleteCategoryRoute, async (c) => {
  const { storeId, categoryId } = c.req.valid('param');
  const deletedCategory = await deleteCategory(storeId, categoryId);
  return c.json(deletedCategory);
});

export default router;
