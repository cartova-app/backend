import { HttpBadRequest, HttpConflict, HttpNotFound } from '@httpx/exception';
import { and, eq } from 'drizzle-orm';
import slugify from 'slug';
import { db } from '../lib/db.js';
import { categories } from '../models/index.js';
import type { CategoryCreate, CategoryQuery, CategoryUpdate } from '../schemas/categories.js';
import { CollectionQuery } from '../utils/collections.js';

export const getAllCategories = async (storeId: string, queryObject: CategoryQuery) => {
  const { q, page = 1, limit = 10, sort = 'asc', sortBy = 'createdAt' } = queryObject;

  const query = new CollectionQuery(db.select().from(categories).$dynamic());

  return query
    .filter(categories.storeId, storeId)
    .search([categories.name, categories.description], q)
    .order(categories[sortBy], sort)
    .getPaginatedResult({ page, limit });
};

export const getCategoryById = async (storeId: string, categoryId: string) => {
  return db.query.categories.findFirst({
    where: and(eq(categories.storeId, storeId), eq(categories.id, categoryId)),
    with: {
      creator: true,
    },
  });
};

export const getCategoryBySlug = async (storeId: string, slug: string) => {
  return db.query.categories.findFirst({
    where: and(eq(categories.storeId, storeId), eq(categories.slug, slug)),
    with: {
      creator: true,
    },
  });
};

export const createCategory = async (categoryData: CategoryCreate, creatorId: string, storeId: string) => {
  const slug = slugify(categoryData.name);

  if (!slug) throw new HttpBadRequest('Invalid category name');

  const existingCategory = await getCategoryBySlug(storeId, slug);
  if (existingCategory) throw new HttpConflict('Category with this name already exists');

  const [category] = await db
    .insert(categories)
    .values({ ...categoryData, slug, storeId, creatorId })
    .returning();

  return category;
};

export const updateCategory = async (storeId: string, categoryId: string, updateData: CategoryUpdate) => {
  const category = await getCategoryById(storeId, categoryId);

  if (!category) throw new HttpNotFound('Category not found');

  const dataToUpdate: CategoryUpdate & { slug?: string } = { ...updateData };
  if (updateData.name) {
    dataToUpdate.slug = slugify(updateData.name);
    const existingCategory = await getCategoryBySlug(storeId, dataToUpdate.slug);
    if (existingCategory && existingCategory.id !== categoryId)
      throw new HttpConflict('Category with this name already exists');
  }

  const [updatedCategory] = await db
    .update(categories)
    .set(dataToUpdate)
    .where(and(eq(categories.storeId, storeId), eq(categories.id, categoryId)))
    .returning();

  return updatedCategory;
};

export const updateCategoryBySlug = async (storeId: string, slug: string, updateData: CategoryUpdate) => {
  const category = await getCategoryBySlug(storeId, slug);

  if (!category) throw new HttpNotFound('Category not found');

  const dataToUpdate: CategoryUpdate & { slug?: string } = { ...updateData };
  if (updateData.name) {
    dataToUpdate.slug = slugify(updateData.name);
    const existingCategory = await getCategoryBySlug(storeId, dataToUpdate.slug);
    if (existingCategory && existingCategory.id !== category.id)
      throw new HttpConflict('Category with this name already exists');
  }

  const [updatedCategory] = await db
    .update(categories)
    .set(dataToUpdate)
    .where(and(eq(categories.storeId, storeId), eq(categories.slug, slug)))
    .returning();

  return updatedCategory;
};

export const updateCategoryIcon = async (storeId: string, categoryId: string, iconUrl: string) => {
  const category = await getCategoryById(storeId, categoryId);
  if (!category) throw new HttpNotFound('Category not found');

  const [updatedCategory] = await db
    .update(categories)
    .set({ icon: iconUrl })
    .where(and(eq(categories.storeId, storeId), eq(categories.id, categoryId)))
    .returning();

  return updatedCategory;
};

export const updateCategoryIconBySlug = async (storeId: string, slug: string, iconUrl: string) => {
  const category = await getCategoryBySlug(storeId, slug);
  if (!category) throw new HttpNotFound('Category not found');

  const [updatedCategory] = await db
    .update(categories)
    .set({ icon: iconUrl })
    .where(and(eq(categories.storeId, storeId), eq(categories.slug, slug)))
    .returning();

  return updatedCategory;
};

export const deleteCategoryIcon = async (storeId: string, categoryId: string) => {
  const category = await getCategoryById(storeId, categoryId);
  if (!category) throw new HttpNotFound('Category not found');

  const [updatedCategory] = await db
    .update(categories)
    .set({ icon: null })
    .where(and(eq(categories.storeId, storeId), eq(categories.id, categoryId)))
    .returning();

  return updatedCategory;
};

export const deleteCategoryIconBySlug = async (storeId: string, slug: string) => {
  const category = await getCategoryBySlug(storeId, slug);
  if (!category) throw new HttpNotFound('Category not found');

  const [updatedCategory] = await db
    .update(categories)
    .set({ icon: null })
    .where(and(eq(categories.storeId, storeId), eq(categories.slug, slug)))
    .returning();

  return updatedCategory;
};

export const deleteCategory = async (storeId: string, categoryId: string) => {
  const category = await getCategoryById(storeId, categoryId);
  if (!category) throw new HttpNotFound('Category not found');

  const [deletedCategory] = await db
    .delete(categories)
    .where(and(eq(categories.storeId, storeId), eq(categories.id, categoryId)))
    .returning();

  return deletedCategory;
};

export const deleteCategoryBySlug = async (storeId: string, slug: string) => {
  const category = await getCategoryBySlug(storeId, slug);
  if (!category) throw new HttpNotFound('Category not found');

  const [deletedCategory] = await db
    .delete(categories)
    .where(and(eq(categories.storeId, storeId), eq(categories.slug, slug)))
    .returning();

  return deletedCategory;
};
