import { relations } from 'drizzle-orm';
import { pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { organizations } from './auth.js';
import { categories } from './categories.js';
import { products } from './products.js';

export const stores = pgTable('stores', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  logo: text(),
  description: text(),
  domain: text().unique(),
  theme: text().notNull().default('basic'),
  type: text().notNull().default('ecommerce'),
  defaultCurrency: text().notNull().default('EGP'),
  allowedCurrencies: text().array().notNull().default(['EGP']),
  createdAt: timestamp().defaultNow().notNull(),
  updatedAt: timestamp()
    .defaultNow()
    .$onUpdateFn(() => new Date())
    .notNull(),
  organizationId: text()
    .notNull()
    .references(() => organizations.id),
});

export const storeRelations = relations(stores, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [stores.organizationId],
    references: [organizations.id],
  }),
  products: many(products),
  categories: many(categories),
}));
