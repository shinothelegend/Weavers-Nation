import { pgTable, text, varchar, boolean, timestamp, numeric, integer, jsonb, pgEnum, index } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const statusEnum = pgEnum('status', ['DRAFT', 'PUBLISHED', 'ARCHIVED']);

const audit = {
  created_at: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updated_at: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
};

export const media = pgTable('media', {
  id: text('id').primaryKey(),
  url: text('url').notNull(),
  alt_text: varchar('alt_text', { length: 255 }),
  mime_type: varchar('mime_type', { length: 100 }),
  size_bytes: integer('size_bytes'),
  created_at: audit.created_at,
});

export const weavers = pgTable('weavers', {
  id: text('id').primaryKey(),
  slug: varchar('slug', { length: 180 }).unique().notNull(),
  name: varchar('name', { length: 150 }).notNull(),
  location: varchar('location', { length: 160 }),
  short_description: varchar('short_description', { length: 280 }),
  biography: text('biography'),
  background: text('background'),
  craft_tradition: text('craft_tradition'),
  primary_craft: varchar('primary_craft', { length: 120 }),
  tags: jsonb('tags').$type<string[]>().default([]).notNull(),
  profile_media_id: text('profile_media_id').references(() => media.id),
  featured: boolean('featured').default(false).notNull(),
  status: statusEnum('status').default('DRAFT').notNull(),
  ...audit,
}, (t) => ({
  byStatus: index('idx_weavers_status').on(t.status),
  byLocation: index('idx_weavers_location').on(t.location),
  byCraft: index('idx_weavers_craft').on(t.primary_craft),
}));

export const designers = pgTable('designers', {
  id: text('id').primaryKey(),
  slug: varchar('slug', { length: 180 }).unique().notNull(),
  name: varchar('name', { length: 150 }).notNull(),
  location: varchar('location', { length: 160 }),
  short_description: varchar('short_description', { length: 280 }),
  biography: text('biography'),
  design_philosophy: text('design_philosophy'),
  specialization: varchar('specialization', { length: 160 }),
  tags: jsonb('tags').$type<string[]>().default([]).notNull(),
  profile_media_id: text('profile_media_id').references(() => media.id),
  featured: boolean('featured').default(false).notNull(),
  status: statusEnum('status').default('DRAFT').notNull(),
  ...audit,
}, (t) => ({
  byStatus: index('idx_designers_status').on(t.status),
  bySpecialization: index('idx_designers_specialization').on(t.specialization),
}));

/** Gallery images of weavers and designers. */
export const profileMedia = pgTable('profile_media', {
  id: text('id').primaryKey(),
  owner_id: text('owner_id').notNull(),
  media_id: text('media_id').notNull().references(() => media.id),
  sort_order: integer('sort_order').default(0).notNull(),
}, (t) => ({ byOwner: index('idx_profile_media_owner').on(t.owner_id, t.sort_order) }));

export const categories = pgTable('categories', {
  id: text('id').primaryKey(),
  slug: varchar('slug', { length: 160 }).unique().notNull(),
  name: varchar('name', { length: 120 }).unique().notNull(),
  description: text('description'),
  image_media_id: text('image_media_id').references(() => media.id),
  is_active: boolean('is_active').default(true).notNull(),
  ...audit,
}, (t) => ({ byActive: index('idx_categories_active').on(t.is_active) }));

export interface ProductAttributes {
  material?: string;
  color?: string;
  dimensions?: string;
  weave?: string;
  origin?: string;
  care?: string;
}

export const products = pgTable('products', {
  id: text('id').primaryKey(),
  slug: varchar('slug', { length: 200 }).unique().notNull(),
  sku: varchar('sku', { length: 80 }).unique(),
  name: varchar('name', { length: 180 }).notNull(),
  short_description: varchar('short_description', { length: 300 }),
  description: text('description'),
  provenance: text('provenance'),
  attributes: jsonb('attributes').$type<ProductAttributes>().default({}).notNull(),
  // Category, weaver and price may be empty on a draft; publishing requires them.
  category_id: text('category_id').references(() => categories.id),
  craft: varchar('craft', { length: 120 }),
  price: numeric('price', { precision: 12, scale: 2 }),
  currency_code: varchar('currency_code', { length: 3 }).default('INR').notNull(),
  availability: boolean('availability').default(true).notNull(),
  weaver_id: text('weaver_id').references(() => weavers.id),
  designer_id: text('designer_id').references(() => designers.id),
  featured: boolean('featured').default(false).notNull(),
  status: statusEnum('status').default('DRAFT').notNull(),
  ...audit,
}, (t) => ({
  byStatus: index('idx_products_status').on(t.status),
  byCategory: index('idx_products_category_status').on(t.category_id, t.status),
  byWeaver: index('idx_products_weaver_status').on(t.weaver_id, t.status),
  byDesigner: index('idx_products_designer_status').on(t.designer_id, t.status),
  byCreated: index('idx_products_created').on(t.created_at),
}));

export const productVariants = pgTable('product_variants', {
  id: text('id').primaryKey(),
  product_id: text('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  sku: varchar('sku', { length: 80 }).unique().notNull(),
  attributes_json: jsonb('attributes_json').$type<Record<string, string>>().notNull(),
  price_override: numeric('price_override', { precision: 12, scale: 2 }),
  available: boolean('available').default(true).notNull(),
  stock_qty: integer('stock_qty'),
  sort_order: integer('sort_order').default(0).notNull(),
}, (t) => ({ byProduct: index('idx_variants_product').on(t.product_id) }));

export const productImages = pgTable('product_images', {
  id: text('id').primaryKey(),
  product_id: text('product_id').notNull().references(() => products.id, { onDelete: 'cascade' }),
  media_id: text('media_id').notNull().references(() => media.id),
  sort_order: integer('sort_order').default(0).notNull(),
  is_primary: boolean('is_primary').default(false).notNull(),
}, (t) => ({ byProduct: index('idx_product_images_product').on(t.product_id, t.sort_order) }));

export const admins = pgTable('admins', {
  id: text('id').primaryKey(),
  email: varchar('email', { length: 255 }).unique().notNull(),
  password: text('password').notNull(),
  // Raised on logout, which invalidates every token issued before it.
  session_epoch: integer('session_epoch').default(0).notNull(),
});

export const weaversRelations = relations(weavers, ({ one, many }) => ({
  products: many(products),
  profile: one(media, { fields: [weavers.profile_media_id], references: [media.id] }),
}));
export const designersRelations = relations(designers, ({ one, many }) => ({
  products: many(products),
  profile: one(media, { fields: [designers.profile_media_id], references: [media.id] }),
}));
export const categoriesRelations = relations(categories, ({ one, many }) => ({
  products: many(products),
  image: one(media, { fields: [categories.image_media_id], references: [media.id] }),
}));
export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, { fields: [products.category_id], references: [categories.id] }),
  weaver: one(weavers, { fields: [products.weaver_id], references: [weavers.id] }),
  designer: one(designers, { fields: [products.designer_id], references: [designers.id] }),
  variants: many(productVariants),
  images: many(productImages),
}));
export const productVariantsRelations = relations(productVariants, ({ one }) => ({
  product: one(products, { fields: [productVariants.product_id], references: [products.id] }),
}));
export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, { fields: [productImages.product_id], references: [products.id] }),
  media: one(media, { fields: [productImages.media_id], references: [media.id] }),
}));
export const profileMediaRelations = relations(profileMedia, ({ one }) => ({
  media: one(media, { fields: [profileMedia.media_id], references: [media.id] }),
}));
