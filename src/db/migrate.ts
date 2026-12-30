import { PGlite } from '@electric-sql/pglite';
import * as path from 'path';
import * as fs from 'fs';

export async function runMigration() {
  const dataDir = path.resolve(process.env.PG_DATA_DIR || './data/pgdata');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const client = new PGlite(dataDir);
  await client.waitReady;

  await client.exec(`
    DO $$ BEGIN
      CREATE TYPE status AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
    EXCEPTION
      WHEN duplicate_object THEN null;
    END $$;

    CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY,
      url TEXT NOT NULL,
      alt_text VARCHAR(255),
      mime_type VARCHAR(100),
      size_bytes INTEGER,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS weavers (
      id TEXT PRIMARY KEY,
      slug VARCHAR(180) UNIQUE NOT NULL,
      name VARCHAR(150) NOT NULL,
      location VARCHAR(160),
      short_description VARCHAR(280),
      biography TEXT,
      craft_tradition TEXT,
      primary_craft VARCHAR(120),
      profile_media_id TEXT,
      featured BOOLEAN NOT NULL DEFAULT FALSE,
      status status NOT NULL DEFAULT 'DRAFT',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS designers (
      id TEXT PRIMARY KEY,
      slug VARCHAR(180) UNIQUE NOT NULL,
      name VARCHAR(150) NOT NULL,
      location VARCHAR(160),
      short_description VARCHAR(280),
      biography TEXT,
      design_philosophy TEXT,
      specialization VARCHAR(160),
      profile_media_id TEXT,
      featured BOOLEAN NOT NULL DEFAULT FALSE,
      status status NOT NULL DEFAULT 'DRAFT',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      slug VARCHAR(160) UNIQUE NOT NULL,
      name VARCHAR(120) UNIQUE NOT NULL,
      description TEXT,
      image_media_id TEXT,
      is_active BOOLEAN NOT NULL DEFAULT TRUE
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      slug VARCHAR(200) UNIQUE NOT NULL,
      sku VARCHAR(80) UNIQUE NOT NULL,
      name VARCHAR(180) NOT NULL,
      short_description VARCHAR(300),
      description TEXT,
      category_id TEXT NOT NULL REFERENCES categories(id),
      craft VARCHAR(120),
      price NUMERIC(12, 2) NOT NULL,
      currency_code VARCHAR(3) NOT NULL DEFAULT 'USD',
      availability BOOLEAN NOT NULL DEFAULT TRUE,
      weaver_id TEXT NOT NULL REFERENCES weavers(id),
      designer_id TEXT REFERENCES designers(id),
      featured BOOLEAN NOT NULL DEFAULT FALSE,
      status status NOT NULL DEFAULT 'DRAFT',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
    CREATE INDEX IF NOT EXISTS idx_products_category_status ON products(category_id, status);
    CREATE INDEX IF NOT EXISTS idx_products_weaver_status ON products(weaver_id, status);

    CREATE TABLE IF NOT EXISTS product_variants (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      sku VARCHAR(80) UNIQUE NOT NULL,
      attributes_json JSONB NOT NULL,
      price_override NUMERIC(12, 2),
      available BOOLEAN NOT NULL DEFAULT TRUE,
      stock_qty INTEGER
    );

    CREATE TABLE IF NOT EXISTS product_images (
      id TEXT PRIMARY KEY,
      product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      media_id TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_primary BOOLEAN NOT NULL DEFAULT FALSE
    );

    CREATE TABLE IF NOT EXISTS admins (
      id TEXT PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      password TEXT NOT NULL
    );
  `);

  console.log('PostgreSQL database migration successfully applied!');
  await client.close();
}

if (process.argv[1] && process.argv[1].includes('migrate.ts')) {
  runMigration().catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}

