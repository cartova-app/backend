import { relations } from 'drizzle-orm';
import { boolean, type PgColumn, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { users } from './auth.js';
import { productCategories } from './product-categories.js';
import { stores } from './stores.js';

export const categories = pgTable(
  'categories',
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    slug: text().notNull(),
    description: text(),
    icon: text(),
    visible: boolean().notNull().default(true),
    isMain: boolean().notNull().default(false),
    createdAt: timestamp().defaultNow().notNull(),
    updatedAt: timestamp()
      .defaultNow()
      .$onUpdateFn(() => new Date())
      .notNull(),
    storeId: uuid()
      .notNull()
      .references(() => stores.id),
    creatorId: text()
      .notNull()
      .references(() => users.id),
    parentId: uuid().references((): PgColumn => categories.id),
  },
  (table) => [uniqueIndex('store_category_slug_unique_idx').on(table.storeId, table.slug)],
);

export const categoryRelations = relations(categories, ({ one, many }) => ({
  store: one(stores, {
    fields: [categories.storeId],
    references: [stores.id],
  }),
  creator: one(users, {
    fields: [categories.creatorId],
    references: [users.id],
  }),
  parent: one(categories, {
    fields: [categories.parentId],
    references: [categories.id],
    relationName: 'subCategories',
  }),
  subCategories: many(categories, {
    relationName: 'subCategories',
  }),
  productCategories: many(productCategories),
}));
