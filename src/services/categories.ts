import { HttpBadRequest, HttpConflict, HttpNotFound } from '@httpx/exception';
import { and, eq, ne } from 'drizzle-orm';
import slugify from 'slug';
import { db } from '../lib/db.js';
import { categories } from '../models/index.js';
import type { CategoryCreate, CategoryQuery, CategoryUpdate } from '../schemas/categories.js';
import { CollectionQuery } from '../utils/collections.js';
import { constructUrl } from './storage.js';

const toCategoryDTO = <
  T extends {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    icon: string | null;
    visible: boolean;
    isMain: boolean;
    createdAt: Date;
    updatedAt: Date;
    storeId: string;
    creatorId: string;
    parentId: string | null;
  },
>(
  category: T,
) => {
  return {
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    visible: category.visible,
    isMain: category.isMain,
    createdAt: category.createdAt,
    updatedAt: category.updatedAt,
    storeId: category.storeId,
    creatorId: category.creatorId,
    parentId: category.parentId,
    icon: category.icon ? { key: category.icon, url: constructUrl('category-icons', category.icon) } : null,
  };
};

export const getAllCategories = async (storeId: string, queryObject: CategoryQuery) => {
  const { q, page = 1, limit = 10, sort = 'asc', sortBy = 'createdAt' } = queryObject;

  const query = new CollectionQuery(db.select().from(categories).$dynamic());
  const result = await query
    .filter(categories.storeId, storeId)
    .search([categories.name, categories.description], q)
    .order(categories[sortBy], sort)
    .getPaginatedResult({ page, limit });

  return {
    items: result.items.map(toCategoryDTO),
    meta: result.meta,
  };
};

export const getCategoryById = async (storeId: string, categoryId: string) => {
  const category = await db.query.categories.findFirst({
    where: and(eq(categories.storeId, storeId), eq(categories.id, categoryId)),
    with: {
      creator: true,
    },
  });

  if (!category) throw new HttpNotFound('Category not found');

  return toCategoryDTO(category);
};

export const getCategoryBySlug = async (storeId: string, slug: string) => {
  const category = await db.query.categories.findFirst({
    where: and(eq(categories.storeId, storeId), eq(categories.slug, slug)),
    with: {
      creator: true,
    },
  });

  if (!category) throw new HttpNotFound('Category not found');

  return toCategoryDTO(category);
};

export const createCategory = async (categoryData: CategoryCreate, creatorId: string, storeId: string) => {
  const slug = slugify(categoryData.name);
  if (!slug) throw new HttpBadRequest('Invalid category name');

  if (!(await isCategoryNameAvailable(storeId, categoryData.name)))
    throw new HttpConflict('Category with this name already exists');

  const [category] = await db
    .insert(categories)
    .values({ ...categoryData, slug, storeId, creatorId })
    .returning();

  return toCategoryDTO(category!);
};

export const updateCategory = async (storeId: string, categoryId: string, updateData: CategoryUpdate) => {
  const category = await getCategoryById(storeId, categoryId);

  if (!category) throw new HttpNotFound('Category not found');

  const dataToUpdate: CategoryUpdate & { slug?: string } = { ...updateData };
  if (updateData.name) {
    dataToUpdate.slug = slugify(updateData.name);
    if (!(await isCategoryNameAvailable(storeId, updateData.name, categoryId)))
      throw new HttpConflict('Category with this name already exists');
  }

  const [updatedCategory] = await db
    .update(categories)
    .set(dataToUpdate)
    .where(and(eq(categories.storeId, storeId), eq(categories.id, categoryId)))
    .returning();

  return toCategoryDTO(updatedCategory!);
};

export const updateCategoryBySlug = async (storeId: string, slug: string, updateData: CategoryUpdate) => {
  const category = await getCategoryBySlug(storeId, slug);

  if (!category) throw new HttpNotFound('Category not found');

  const dataToUpdate: CategoryUpdate & { slug?: string } = { ...updateData };
  if (updateData.name) {
    dataToUpdate.slug = slugify(updateData.name);
    if (!(await isCategoryNameAvailable(storeId, updateData.name, category.id)))
      throw new HttpConflict('Category with this name already exists');
  }

  const [updatedCategory] = await db
    .update(categories)
    .set(dataToUpdate)
    .where(and(eq(categories.storeId, storeId), eq(categories.slug, slug)))
    .returning();

  return toCategoryDTO(updatedCategory!);
};

export const updateCategoryIcon = async (storeId: string, categoryId: string, iconKey: string) => {
  const category = await getCategoryById(storeId, categoryId);
  if (!category) throw new HttpNotFound('Category not found');

  const [updatedCategory] = await db
    .update(categories)
    .set({ icon: iconKey })
    .where(and(eq(categories.storeId, storeId), eq(categories.id, categoryId)))
    .returning();

  return toCategoryDTO(updatedCategory!);
};

export const updateCategoryIconBySlug = async (storeId: string, slug: string, iconKey: string) => {
  const category = await getCategoryBySlug(storeId, slug);
  if (!category) throw new HttpNotFound('Category not found');

  const [updatedCategory] = await db
    .update(categories)
    .set({ icon: iconKey })
    .where(and(eq(categories.storeId, storeId), eq(categories.slug, slug)))
    .returning();

  return toCategoryDTO(updatedCategory!);
};

export const deleteCategoryIcon = async (storeId: string, categoryId: string) => {
  const category = await getCategoryById(storeId, categoryId);
  if (!category) throw new HttpNotFound('Category not found');

  const [updatedCategory] = await db
    .update(categories)
    .set({ icon: null })
    .where(and(eq(categories.storeId, storeId), eq(categories.id, categoryId)))
    .returning();

  return toCategoryDTO(updatedCategory!);
};

export const deleteCategoryIconBySlug = async (storeId: string, slug: string) => {
  const category = await getCategoryBySlug(storeId, slug);
  if (!category) throw new HttpNotFound('Category not found');

  const [updatedCategory] = await db
    .update(categories)
    .set({ icon: null })
    .where(and(eq(categories.storeId, storeId), eq(categories.slug, slug)))
    .returning();

  return toCategoryDTO(updatedCategory!);
};

export const deleteCategory = async (storeId: string, categoryId: string) => {
  const category = await getCategoryById(storeId, categoryId);
  if (!category) throw new HttpNotFound('Category not found');

  const [deletedCategory] = await db
    .delete(categories)
    .where(and(eq(categories.storeId, storeId), eq(categories.id, categoryId)))
    .returning();

  return toCategoryDTO(deletedCategory!);
};

export const deleteCategoryBySlug = async (storeId: string, slug: string) => {
  const category = await getCategoryBySlug(storeId, slug);
  if (!category) throw new HttpNotFound('Category not found');

  const [deletedCategory] = await db
    .delete(categories)
    .where(and(eq(categories.storeId, storeId), eq(categories.slug, slug)))
    .returning();

  return toCategoryDTO(deletedCategory!);
};

export const isCategoryNameAvailable = async (storeId: string, name: string, excludeCategoryId?: string) => {
  const slug = slugify(name);
  if (!slug) return false;

  const conditions = [eq(categories.storeId, storeId), eq(categories.slug, slug)];
  if (excludeCategoryId) conditions.push(ne(categories.id, excludeCategoryId));

  const existingCategory = await db.query.categories.findFirst({
    where: and(...conditions),
  });

  return !existingCategory;
};
