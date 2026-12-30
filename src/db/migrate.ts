/** Idempotent schema. Runs once per process when the database opens, so a fresh clone needs no extra step. */
export const DDL = `
DO $$ BEGIN CREATE TYPE status AS ENUM ('DRAFT','PUBLISHED','ARCHIVED'); EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY, url TEXT NOT NULL, alt_text VARCHAR(255), mime_type VARCHAR(100), size_bytes INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS weavers (
  id TEXT PRIMARY KEY, slug VARCHAR(180) UNIQUE NOT NULL, name VARCHAR(150) NOT NULL, location VARCHAR(160),
  short_description VARCHAR(280), biography TEXT, background TEXT, craft_tradition TEXT, primary_craft VARCHAR(120),
  tags JSONB NOT NULL DEFAULT '[]', profile_media_id TEXT REFERENCES media(id),
  featured BOOLEAN NOT NULL DEFAULT FALSE, status status NOT NULL DEFAULT 'DRAFT',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS designers (
  id TEXT PRIMARY KEY, slug VARCHAR(180) UNIQUE NOT NULL, name VARCHAR(150) NOT NULL, location VARCHAR(160),
  short_description VARCHAR(280), biography TEXT, design_philosophy TEXT, specialization VARCHAR(160),
  tags JSONB NOT NULL DEFAULT '[]', profile_media_id TEXT REFERENCES media(id),
  featured BOOLEAN NOT NULL DEFAULT FALSE, status status NOT NULL DEFAULT 'DRAFT',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS profile_media (
  id TEXT PRIMARY KEY, owner_id TEXT NOT NULL, media_id TEXT NOT NULL REFERENCES media(id), sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY, slug VARCHAR(160) UNIQUE NOT NULL, name VARCHAR(120) UNIQUE NOT NULL, description TEXT,
  image_media_id TEXT REFERENCES media(id), is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY, slug VARCHAR(200) UNIQUE NOT NULL, sku VARCHAR(80) UNIQUE, name VARCHAR(180) NOT NULL,
  short_description VARCHAR(300), description TEXT, provenance TEXT, attributes JSONB NOT NULL DEFAULT '{}',
  category_id TEXT REFERENCES categories(id), craft VARCHAR(120), price NUMERIC(12,2) CHECK (price >= 0),
  currency_code VARCHAR(3) NOT NULL DEFAULT 'INR', availability BOOLEAN NOT NULL DEFAULT TRUE,
  weaver_id TEXT REFERENCES weavers(id), designer_id TEXT REFERENCES designers(id),
  featured BOOLEAN NOT NULL DEFAULT FALSE, status status NOT NULL DEFAULT 'DRAFT',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS product_variants (
  id TEXT PRIMARY KEY, product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE, sku VARCHAR(80) UNIQUE NOT NULL,
  attributes_json JSONB NOT NULL, price_override NUMERIC(12,2) CHECK (price_override >= 0),
  available BOOLEAN NOT NULL DEFAULT TRUE, stock_qty INTEGER CHECK (stock_qty >= 0), sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS product_images (
  id TEXT PRIMARY KEY, product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  media_id TEXT NOT NULL REFERENCES media(id), sort_order INTEGER NOT NULL DEFAULT 0, is_primary BOOLEAN NOT NULL DEFAULT FALSE
);
CREATE TABLE IF NOT EXISTS admins (
  id TEXT PRIMARY KEY, email VARCHAR(255) UNIQUE NOT NULL, password TEXT NOT NULL, session_epoch INTEGER NOT NULL DEFAULT 0
);

-- Upgrades for databases created by the first version of this app.
ALTER TABLE weavers ADD COLUMN IF NOT EXISTS background TEXT;
ALTER TABLE weavers ADD COLUMN IF NOT EXISTS tags JSONB NOT NULL DEFAULT '[]';
ALTER TABLE designers ADD COLUMN IF NOT EXISTS tags JSONB NOT NULL DEFAULT '[]';
ALTER TABLE categories ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE categories ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();
ALTER TABLE products ADD COLUMN IF NOT EXISTS provenance TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS attributes JSONB NOT NULL DEFAULT '{}';
ALTER TABLE products ALTER COLUMN category_id DROP NOT NULL;
ALTER TABLE products ALTER COLUMN weaver_id DROP NOT NULL;
ALTER TABLE products ALTER COLUMN price DROP NOT NULL;
ALTER TABLE products ALTER COLUMN sku DROP NOT NULL;
ALTER TABLE products ALTER COLUMN currency_code SET DEFAULT 'INR';
ALTER TABLE product_variants ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
ALTER TABLE admins ADD COLUMN IF NOT EXISTS session_epoch INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_weavers_status ON weavers(status);
CREATE INDEX IF NOT EXISTS idx_weavers_location ON weavers(location);
CREATE INDEX IF NOT EXISTS idx_weavers_craft ON weavers(primary_craft);
CREATE INDEX IF NOT EXISTS idx_designers_status ON designers(status);
CREATE INDEX IF NOT EXISTS idx_designers_specialization ON designers(specialization);
CREATE INDEX IF NOT EXISTS idx_profile_media_owner ON profile_media(owner_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_categories_active ON categories(is_active);
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_category_status ON products(category_id, status);
CREATE INDEX IF NOT EXISTS idx_products_weaver_status ON products(weaver_id, status);
CREATE INDEX IF NOT EXISTS idx_products_designer_status ON products(designer_id, status);
CREATE INDEX IF NOT EXISTS idx_products_created ON products(created_at);
CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id, sort_order);
CREATE UNIQUE INDEX IF NOT EXISTS uq_product_primary_image ON product_images(product_id) WHERE is_primary;
`;
