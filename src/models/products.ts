import { relations } from 'drizzle-orm';
import { boolean, doublePrecision, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { users } from './auth.js';
import { productCategories } from './product-categories.js';
import { stores } from './stores.js';

export const products = pgTable('products', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  description: text(),
  price: doublePrecision().notNull(),
  visible: boolean().notNull().default(true),
  images: text().array().notNull().default([]),
  quantity: integer().notNull().default(0),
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
});

export const productRelations = relations(products, ({ one, many }) => ({
  store: one(stores, {
    fields: [products.storeId],
    references: [stores.id],
  }),
  creator: one(users, {
    fields: [products.creatorId],
    references: [users.id],
  }),
  productCategories: many(productCategories),
}));
