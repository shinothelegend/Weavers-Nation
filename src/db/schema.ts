import { pgTable, text, varchar, boolean, timestamp, numeric, integer, jsonb, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const statusEnum = pgEnum('status', ['DRAFT', 'PUBLISHED', 'ARCHIVED']);

// 2.1. WEAVER ENTITY
export const weavers = pgTable('weavers', {
  id: text('id').primaryKey(),
  slug: varchar('slug', { length: 180 }).unique().notNull(),
  name: varchar('name', { length: 150 }).notNull(),
  location: varchar('location', { length: 160 }),
  short_description: varchar('short_description', { length: 280 }),
  biography: text('biography'),
  craft_tradition: text('craft_tradition'),
  primary_craft: varchar('primary_craft', { length: 120 }),
  profile_media_id: text('profile_media_id'),
  featured: boolean('featured').default(false).notNull(),
  status: statusEnum('status').default('DRAFT').notNull(),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// 2.2. DESIGNER ENTITY
export const designers = pgTable('designers', {
  id: text('id').primaryKey(),
  slug: varchar('slug', { length: 180 }).unique().notNull(),
  name: varchar('name', { length: 150 }).notNull(),
  location: varchar('location', { length: 160 }),
  short_description: varchar('short_description', { length: 280 }),
  biography: text('biography'),
  design_philosophy: text('design_philosophy'),
  specialization: varchar('specialization', { length: 160 }),
  profile_media_id: text('profile_media_id'),
  featured: boolean('featured').default(false).notNull(),
  status: statusEnum('status').default('DRAFT').notNull(),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// 2.3. CATEGORY ENTITY
export const categories = pgTable('categories', {
  id: text('id').primaryKey(),
  slug: varchar('slug', { length: 160 }).unique().notNull(),
  name: varchar('name', { length: 120 }).unique().notNull(),
  description: text('description'),
  image_media_id: text('image_media_id'),
  is_active: boolean('is_active').default(true).notNull(),
});

// 2.4. PRODUCT ENTITY
export const products = pgTable('products', {
  id: text('id').primaryKey(),
  slug: varchar('slug', { length: 200 }).unique().notNull(),
  sku: varchar('sku', { length: 80 }).unique().notNull(),
  name: varchar('name', { length: 180 }).notNull(),
  short_description: varchar('short_description', { length: 300 }),
  description: text('description'),
  category_id: text('category_id').notNull().references(() => categories.id),
  craft: varchar('craft', { length: 120 }),
  price: numeric('price', { precision: 12, scale: 2 }).notNull(),
  currency_code: varchar('currency_code', { length: 3 }).default('USD').notNull(),
  availability: boolean('availability').default(true).notNull(),
  weaver_id: text('weaver_id').notNull().references(() => weavers.id),
  designer_id: text('designer_id').references(() => designers.id),
  featured: boolean('featured').default(false).notNull(),
  status: statusEnum('status').default('DRAFT').notNull(),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

// 2.5. PRODUCT_VARIANT ENTITY
export const productVariants = pgTable('product_variants', {
  id: text('id').primaryKey(),
  product_id: text('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  sku: varchar('sku', { length: 80 }).unique().notNull(),
  attributes_json: jsonb('attributes_json').notNull(),
  price_override: numeric('price_override', { precision: 12, scale: 2 }),
  available: boolean('available').default(true).notNull(),
  stock_qty: integer('stock_qty'),
});

// 2.6. PRODUCT_IMAGE ENTITY
export const productImages = pgTable('product_images', {
  id: text('id').primaryKey(),
  product_id: text('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  media_id: text('media_id').notNull(),
  sort_order: integer('sort_order').default(0).notNull(),
  is_primary: boolean('is_primary').default(false).notNull(),
});

// ADMIN ENTITY
export const admins = pgTable('admins', {
  id: text('id').primaryKey(),
  email: varchar('email', { length: 255 }).unique().notNull(),
  password: text('password').notNull(),
});

// MEDIA ENTITY
export const media = pgTable('media', {
  id: text('id').primaryKey(),
  url: text('url').notNull(),
  alt_text: varchar('alt_text', { length: 255 }),
  mime_type: varchar('mime_type', { length: 100 }),
  size_bytes: integer('size_bytes'),
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
});

// RELATIONS
export const weaversRelations = relations(weavers, ({ many }) => ({
  products: many(products),
}));

export const designersRelations = relations(designers, ({ many }) => ({
  products: many(products),
}));

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.category_id],
    references: [categories.id],
  }),
  weaver: one(weavers, {
    fields: [products.weaver_id],
    references: [weavers.id],
  }),
  designer: one(designers, {
    fields: [products.designer_id],
    references: [designers.id],
  }),
  variants: many(productVariants),
  images: many(productImages),
}));

export const productVariantsRelations = relations(productVariants, ({ one }) => ({
  product: one(products, {
    fields: [productVariants.product_id],
    references: [products.id],
  }),
}));

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, {
    fields: [productImages.product_id],
    references: [products.id],
  }),
}));

