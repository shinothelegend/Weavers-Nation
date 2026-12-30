import { and, asc, count, desc, eq, inArray, ne } from 'drizzle-orm';
import { randomUUID } from 'crypto';
import { getDb, type Db } from '@/db';
import { categories, designers, media, productImages, products, productVariants, profileMedia, weavers } from '@/db/schema';
import { categorySchema, designerPublishErrors, designerSchema, productPublishErrors, productSchema, weaverPublishErrors, weaverSchema, type FieldErrors } from '@/domain/validation';
import { slugify, uniqueSlug } from '@/domain/slug';
import { ApiError, notFound } from './http';

/* Every admin write. Rules live here, never only in the forms. */

export type Entity = 'weavers' | 'designers' | 'products' | 'categories';
export const isEntity = (s: string): s is Entity => ['weavers', 'designers', 'products', 'categories'].includes(s);
export const ACTIONS = ['publish', 'unpublish', 'archive'] as const;
export type Action = (typeof ACTIONS)[number];

const TABLES = { weavers, designers, products, categories };
type Tx = Pick<Db, 'select' | 'insert' | 'update' | 'delete' | 'query'>;

async function slugTaken(tx: Tx, entity: Entity, slug: string, exceptId?: string) {
  const t = TABLES[entity] as typeof categories;
  const [r] = await tx.select({ id: t.id }).from(t).where(and(eq(t.slug, slug), exceptId ? ne(t.id, exceptId) : undefined)).limit(1);
  return !!r;
}

/** New records get a generated address; a published address never changes, so shared links keep working. */
async function resolveSlug(tx: Tx, entity: Entity, name: string, wanted: string | null | undefined, current?: { id: string; slug: string; locked: boolean }) {
  if (current) {
    if (!wanted || slugify(wanted) === current.slug) return current.slug;
    if (current.locked) throw new ApiError('CONFLICT', 'The web address cannot change while this is published.', { slug: 'Unpublish first to change the web address.' });
  }
  if (wanted) {
    const s = slugify(wanted);
    if (!s) throw new ApiError('VALIDATION_ERROR', 'Some details need fixing.', { slug: 'Use letters and numbers in the web address.' });
    if (await slugTaken(tx, entity, s, current?.id)) throw new ApiError('CONFLICT', 'This web address is already in use.', { slug: 'This web address is already in use.' });
    return s;
  }
  return uniqueSlug(name, (s) => slugTaken(tx, entity, s, current?.id));
}

async function requireMedia(tx: Tx, ids: (string | null | undefined)[]) {
  const want = [...new Set(ids.filter(Boolean) as string[])];
  if (!want.length) return;
  const found = await tx.select({ id: media.id }).from(media).where(inArray(media.id, want));
  if (found.length !== want.length) throw new ApiError('VALIDATION_ERROR', 'A photo is missing. Please upload it again.', { images: 'A photo is missing. Please upload it again.' });
}

async function setGallery(tx: Tx, ownerId: string, ids?: string[]) {
  if (!ids) return;
  await tx.delete(profileMedia).where(eq(profileMedia.owner_id, ownerId));
  if (ids.length) await tx.insert(profileMedia).values(ids.map((media_id, sort_order) => ({ id: randomUUID(), owner_id: ownerId, media_id, sort_order })));
}

const fail = (what: string, fields: FieldErrors) => {
  if (Object.keys(fields).length) throw new ApiError('VALIDATION_ERROR', `${what} cannot be published yet.`, fields);
};

async function publishedProductCount(tx: Tx, col: typeof products.weaver_id | typeof products.category_id, id: string) {
  const [r] = await tx.select({ n: count() }).from(products).where(and(eq(col, id), eq(products.status, 'PUBLISHED')));
  return Number(r.n);
}

/** Strict check, run on publish and again on every edit of a record that is already public. */
async function assertPublishable(tx: Tx, entity: Entity, id: string) {
  if (entity === 'weavers') {
    const w = (await tx.query.weavers.findFirst({ where: eq(weavers.id, id) }))!;
    fail('This weaver', weaverPublishErrors({ name: w.name, slug: w.slug, profileMediaId: w.profile_media_id, location: w.location, primaryCraft: w.primary_craft }));
  } else if (entity === 'designers') {
    const d = (await tx.query.designers.findFirst({ where: eq(designers.id, id) }))!;
    fail('This designer', designerPublishErrors({ name: d.name, slug: d.slug, profileMediaId: d.profile_media_id, specialization: d.specialization }));
  } else if (entity === 'products') {
    const p = (await tx.query.products.findFirst({ where: eq(products.id, id), with: { category: true, weaver: true, images: true } }))!;
    fail('This product', productPublishErrors({
      name: p.name, slug: p.slug, sku: p.sku, price: p.price, currencyCode: p.currency_code, availability: p.availability,
      category: p.category ? { isActive: p.category.is_active } : null, weaver: p.weaver, primaryImages: p.images.filter((i) => i.is_primary).length,
    }));
  }
}

const drop = <T extends Record<string, unknown>>(o: T) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as Partial<T>;

export async function save(entity: Entity, body: unknown, id?: string) {
  const db = await getDb();
  const savedId = await db.transaction(async (t) => {
    const tx = t as unknown as Tx;
    const table = TABLES[entity] as typeof weavers;
    let existing: any = null;
    if (id) {
      [existing] = await tx.select().from(table).where(eq(table.id, id));
      if (!existing) throw notFound('Record');
    }
    const patch = <S extends { parse: (v: unknown) => any; partial?: () => { parse: (v: unknown) => any } }>(s: S) => (id && s.partial ? s.partial() : s).parse(body);
    const rid = id || randomUUID();
    const live = existing?.status === 'PUBLISHED';
    const current = existing ? { id: rid, slug: existing.slug, locked: entity === 'categories' ? false : live } : undefined;
    const now = new Date();

    if (entity === 'categories') {
      const v = patch(categorySchema);
      await requireMedia(tx, [v.imageMediaId]);
      if (existing?.is_active && v.isActive === false) await assertCategoryFree(tx, rid);
      const row = drop({ name: v.name, description: v.description, image_media_id: v.imageMediaId, is_active: v.isActive, updated_at: now, slug: await resolveSlug(tx, entity, v.name ?? existing.name, v.slug, current) });
      if (existing) await tx.update(categories).set(row).where(eq(categories.id, rid));
      else await tx.insert(categories).values({ id: rid, ...row } as typeof categories.$inferInsert);
      return rid;
    }

    if (entity === 'products') {
      const v = patch(productSchema);
      await requireMedia(tx, (v.images || []).map((i: any) => i.mediaId));
      const row = drop({
        name: v.name, sku: v.sku, short_description: v.shortDescription, description: v.description, provenance: v.provenance,
        attributes: v.attributes ? Object.fromEntries(Object.entries(v.attributes).filter(([, x]) => x)) : undefined,
        category_id: v.categoryId, craft: v.craft, price: v.price, currency_code: v.currencyCode, availability: v.availability,
        weaver_id: v.weaverId, designer_id: v.designerId, featured: v.featured, updated_at: now,
        slug: await resolveSlug(tx, entity, v.name ?? existing.name, v.slug, current),
      });
      if (existing) await tx.update(products).set(row).where(eq(products.id, rid));
      else await tx.insert(products).values({ id: rid, ...row } as typeof products.$inferInsert);
      if (v.images) {
        const main = Math.max(0, v.images.findIndex((i: any) => i.isPrimary));
        await tx.delete(productImages).where(eq(productImages.product_id, rid));
        if (v.images.length) await tx.insert(productImages).values(v.images.map((i: any, n: number) => ({ id: randomUUID(), product_id: rid, media_id: i.mediaId, sort_order: n, is_primary: n === main })));
      }
      if (v.variants) {
        // Keep ids stable so carts that already hold an option still match it.
        const old = await tx.select({ id: productVariants.id }).from(productVariants).where(eq(productVariants.product_id, rid));
        const mine = new Set(old.map((o) => o.id));
        await tx.delete(productVariants).where(eq(productVariants.product_id, rid));
        if (v.variants.length) await tx.insert(productVariants).values(v.variants.map((x: any, n: number) => ({
          id: x.id && mine.has(x.id) ? x.id : randomUUID(), product_id: rid, sku: x.sku, attributes_json: x.attributes, price_override: x.priceOverride ?? null, available: x.available, stock_qty: x.stockQty, sort_order: n,
        })));
      }
    } else {
      const v = patch(entity === 'weavers' ? weaverSchema : designerSchema);
      await requireMedia(tx, [v.profileMediaId, ...(v.galleryMediaIds || [])]);
      const common = {
        name: v.name, location: v.location, short_description: v.shortDescription, biography: v.biography, tags: v.tags,
        profile_media_id: v.profileMediaId, featured: v.featured, updated_at: now, slug: await resolveSlug(tx, entity, v.name ?? existing.name, v.slug, current),
      };
      const row = drop(entity === 'weavers'
        ? { ...common, background: v.background, craft_tradition: v.craftTradition, primary_craft: v.primaryCraft }
        : { ...common, design_philosophy: v.designPhilosophy, specialization: v.specialization });
      const tbl = (entity === 'weavers' ? weavers : designers) as typeof weavers;
      if (existing) await tx.update(tbl).set(row as any).where(eq(tbl.id, rid));
      else await tx.insert(tbl).values({ id: rid, ...row } as any);
      await setGallery(tx, rid, v.galleryMediaIds);
    }
    // Rolls the whole edit back if it would leave a public record incomplete.
    if (live) await assertPublishable(tx, entity, rid);
    return rid;
  });
  return getOne(entity, savedId);
}

async function assertCategoryFree(tx: Tx, id: string) {
  const n = await publishedProductCount(tx, products.category_id, id);
  if (n) throw new ApiError('CONFLICT', `${n} published ${n === 1 ? 'product uses' : 'products use'} this category. Move or unpublish ${n === 1 ? 'it' : 'them'} first.`);
}

export async function transition(entity: Entity, id: string, action: Action) {
  if (entity === 'categories') throw new ApiError('CONFLICT', 'Categories are active or inactive; they are not published.');
  const db = await getDb();
  await db.transaction(async (t) => {
    const tx = t as unknown as Tx;
    const table = TABLES[entity] as typeof weavers;
    const [row] = await tx.select().from(table).where(eq(table.id, id));
    if (!row) throw notFound('Record');
    if (action === 'unpublish' && row.status !== 'PUBLISHED' && row.status !== 'ARCHIVED') throw new ApiError('CONFLICT', 'This is already a draft.');
    if (action === 'publish') {
      if (row.status === 'ARCHIVED') throw new ApiError('CONFLICT', 'Restore this to draft before publishing it.');
      await assertPublishable(tx, entity, id);
    } else if (entity === 'weavers' && row.status === 'PUBLISHED') {
      const n = await publishedProductCount(tx, products.weaver_id, id);
      if (n) throw new ApiError('CONFLICT', `${n} published ${n === 1 ? 'product belongs' : 'products belong'} to this weaver. Reassign or unpublish ${n === 1 ? 'it' : 'them'} first.`);
    }
    const status = action === 'publish' ? 'PUBLISHED' : action === 'archive' ? 'ARCHIVED' : 'DRAFT';
    await tx.update(table).set({ status, updated_at: new Date() }).where(eq(table.id, id));
  });
  return getOne(entity, id);
}

export async function getOne(entity: Entity, id: string) {
  const db = await getDb();
  if (entity === 'categories') {
    const c = await db.query.categories.findFirst({ where: eq(categories.id, id), with: { image: true } });
    if (!c) throw notFound('Category');
    return { id: c.id, name: c.name, slug: c.slug, description: c.description, isActive: c.is_active, image: c.image ? { id: c.image.id, url: c.image.url } : null };
  }
  if (entity === 'products') {
    const p = await db.query.products.findFirst({ where: eq(products.id, id), with: { images: { with: { media: true }, orderBy: [asc(productImages.sort_order)] }, variants: { orderBy: [asc(productVariants.sort_order)] } } });
    if (!p) throw notFound('Product');
    return {
      id: p.id, name: p.name, slug: p.slug, sku: p.sku, shortDescription: p.short_description, description: p.description, provenance: p.provenance, attributes: p.attributes,
      categoryId: p.category_id, craft: p.craft, price: p.price, currencyCode: p.currency_code, availability: p.availability, weaverId: p.weaver_id, designerId: p.designer_id,
      featured: p.featured, status: p.status, updatedAt: p.updated_at,
      images: p.images.map((i) => ({ mediaId: i.media_id, url: i.media.url, isPrimary: i.is_primary })),
      variants: p.variants.map((v) => ({ id: v.id, sku: v.sku, attributes: v.attributes_json, priceOverride: v.price_override, available: v.available, stockQty: v.stock_qty })),
    };
  }
  const row: any = entity === 'weavers'
    ? await db.query.weavers.findFirst({ where: eq(weavers.id, id), with: { profile: true } })
    : await db.query.designers.findFirst({ where: eq(designers.id, id), with: { profile: true } });
  if (!row) throw notFound(entity === 'weavers' ? 'Weaver' : 'Designer');
  const pics = await db.query.profileMedia.findMany({ where: eq(profileMedia.owner_id, id), orderBy: [asc(profileMedia.sort_order)], with: { media: true } });
  return {
    id: row.id, name: row.name, slug: row.slug, location: row.location, shortDescription: row.short_description, biography: row.biography, tags: row.tags,
    featured: row.featured, status: row.status, updatedAt: row.updated_at, profile: row.profile ? { id: row.profile.id, url: row.profile.url } : null,
    gallery: pics.map((g) => ({ mediaId: g.media_id, url: g.media.url })),
    ...(entity === 'weavers' ? { background: row.background, craftTradition: row.craft_tradition, primaryCraft: row.primary_craft } : { designPhilosophy: row.design_philosophy, specialization: row.specialization }),
  };
}

export interface AdminRow { id: string; slug: string; name: string; detail: string; image: string | null; status: string; featured: boolean; price?: string | null; available?: boolean; updatedAt: string; count?: number }

export async function listAll(entity: Entity): Promise<AdminRow[]> {
  const db = await getDb();
  if (entity === 'categories') {
    const [rows, n] = await Promise.all([db.query.categories.findMany({ orderBy: [asc(categories.name)], with: { image: true } }), db.select({ id: products.category_id, n: count() }).from(products).groupBy(products.category_id)]);
    const by = new Map(n.map((x) => [x.id, Number(x.n)]));
    return rows.map((c) => ({ id: c.id, slug: c.slug, name: c.name, detail: c.description || '', image: c.image?.url || null, status: c.is_active ? 'ACTIVE' : 'INACTIVE', featured: false, updatedAt: c.updated_at.toISOString(), count: by.get(c.id) || 0 }));
  }
  if (entity === 'products') {
    const rows = await db.query.products.findMany({ orderBy: [desc(products.updated_at)], with: { images: { with: { media: true } }, weaver: true, category: true } });
    return rows.map((p) => ({ id: p.id, slug: p.slug, name: p.name, detail: [p.category?.name, p.weaver?.name].filter(Boolean).join(' · '), image: (p.images.find((i) => i.is_primary) || p.images[0])?.media.url || null, status: p.status, featured: p.featured, price: p.price, available: p.availability, updatedAt: p.updated_at.toISOString() }));
  }
  const rows: any[] = entity === 'weavers'
    ? await db.query.weavers.findMany({ orderBy: [desc(weavers.updated_at)], with: { profile: true } })
    : await db.query.designers.findMany({ orderBy: [desc(designers.updated_at)], with: { profile: true } });
  return rows.map((r) => ({ id: r.id, slug: r.slug, name: r.name, detail: [r.primary_craft || r.specialization, r.location].filter(Boolean).join(' · '), image: r.profile?.url || null, status: r.status, featured: r.featured, updatedAt: r.updated_at.toISOString() }));
}

export async function metrics() {
  const db = await getDb();
  const n = async (t: any, where?: any) => Number((await db.select({ n: count() }).from(t).where(where))[0].n);
  const [totalWeavers, totalDesigners, totalProducts, publishedProducts, draftProducts, activeCategories] = await Promise.all([
    n(weavers), n(designers), n(products), n(products, eq(products.status, 'PUBLISHED')), n(products, eq(products.status, 'DRAFT')), n(categories, eq(categories.is_active, true)),
  ]);
  return { totalWeavers, totalDesigners, totalProducts, publishedProducts, draftProducts, activeCategories };
}
