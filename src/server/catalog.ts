import { and, asc, count, desc, eq, gte, ilike, inArray, isNotNull, lte, ne, or, sql, type SQL } from 'drizzle-orm';
import { getDb } from '@/db';
import { categories, designers, products, profileMedia, weavers } from '@/db/schema';
import { isPurchasable, type Variant } from '@/domain/variants';

/* Public reads. Everything here returns PUBLISHED records only, unless `preview` is set by a signed-in admin. */

const PUBLISHED = 'PUBLISHED' as const;
const like = (s: string) => `%${s.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
const list = (s?: string | null) => (s || '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, 30);
const int = (s: string | null | undefined, d: number, max: number) => Math.min(max, Math.max(1, parseInt(s || '', 10) || d));
export const stateOf = (location?: string | null) => location?.split(',').pop()?.trim() || null;

const productWith = {
  category: true, weaver: { with: { profile: true } }, designer: { with: { profile: true } },
  images: { with: { media: true }, orderBy: (t: any, o: any) => [desc(t.is_primary), o.asc(t.sort_order)] },
  variants: { orderBy: (t: any, o: any) => [o.asc(t.sort_order), o.asc(t.sku)] },
} as const;

export type ProductRow = NonNullable<Awaited<ReturnType<typeof productRow>>>;
async function productRow(where: SQL | undefined) {
  const db = await getDb();
  return db.query.products.findFirst({ where, with: productWith });
}

const person = (p: { slug: string; name: string; location: string | null; status: string; profile?: { url: string } | null } | null) =>
  p && p.status === PUBLISHED ? { slug: p.slug, name: p.name, location: p.location, image: p.profile?.url || null } : null;

const variantView = (v: ProductRow['variants'][number]): Variant => ({
  id: v.id, sku: v.sku, attributes: v.attributes_json, priceOverride: v.price_override, available: v.available, stockQty: v.stock_qty,
});

export function productCard(p: ProductRow) {
  const variants = p.variants.map(variantView);
  return {
    id: p.id, slug: p.slug, name: p.name, price: p.price, currencyCode: p.currency_code, craft: p.craft,
    availability: p.availability && (!variants.length || variants.some(isPurchasable)),
    image: p.images[0]?.media.url || null, imageAlt: p.images[0]?.media.alt_text || p.name, hoverImage: p.images[1]?.media.url || null,
    category: p.category ? { slug: p.category.slug, name: p.category.name } : null,
    weaver: person(p.weaver), designer: person(p.designer), hasVariants: variants.length > 0,
  };
}
export type ProductCardView = ReturnType<typeof productCard>;

export function productDetail(p: ProductRow) {
  return {
    ...productCard(p), sku: p.sku, status: p.status, shortDescription: p.short_description, description: p.description, provenance: p.provenance,
    attributes: p.attributes || {}, images: p.images.map((i) => ({ url: i.media.url, alt: i.media.alt_text || p.name })), variants: p.variants.map(variantView),
    weaverStory: p.weaver?.status === PUBLISHED ? p.weaver.short_description : null,
  };
}
export type ProductDetailView = ReturnType<typeof productDetail>;

export interface Paged<T> { items: T[]; page: number; pageSize: number; total: number }

export async function listProducts(q: URLSearchParams): Promise<Paged<ProductCardView>> {
  const db = await getDb();
  const page = int(q.get('page'), 1, 10000);
  const pageSize = int(q.get('pageSize'), 24, 100);
  const cond: (SQL | undefined)[] = [eq(products.status, PUBLISHED)];

  const idsOf = (t: typeof categories | typeof weavers | typeof designers, keys: string[], live: SQL) =>
    db.select({ id: t.id }).from(t as typeof categories).where(and(or(inArray(t.slug, keys), inArray(t.id, keys)), live));

  const term = q.get('query')?.trim().slice(0, 100);
  if (term) {
    // Every word has to match somewhere, so "ikat saree" finds ikat pieces in the Sarees category.
    for (const w of term.split(/\s+/).slice(0, 6)) {
      const stem = w.length > 4 ? w.replace(/s$/i, '') : w;
      cond.push(or(
        ilike(products.name, like(stem)), ilike(products.craft, like(stem)), ilike(products.short_description, like(stem)),
        inArray(products.category_id, db.select({ id: categories.id }).from(categories).where(ilike(categories.name, like(stem)))),
        inArray(products.weaver_id, db.select({ id: weavers.id }).from(weavers).where(and(eq(weavers.status, PUBLISHED), or(ilike(weavers.name, like(stem)), ilike(weavers.location, like(stem))))))
      ));
    }
  }
  const cats = list(q.get('category')), ws = list(q.get('weaver')), ds = list(q.get('designer')), crafts = list(q.get('craft')), states = list(q.get('state'));
  if (cats.length) cond.push(inArray(products.category_id, idsOf(categories, cats, eq(categories.is_active, true))));
  if (ws.length) cond.push(inArray(products.weaver_id, idsOf(weavers, ws, eq(weavers.status, PUBLISHED))));
  if (ds.length) cond.push(inArray(products.designer_id, idsOf(designers, ds, eq(designers.status, PUBLISHED))));
  if (crafts.length) cond.push(inArray(sql`lower(${products.craft})`, crafts.map((c) => c.toLowerCase())));
  if (states.length) cond.push(inArray(products.weaver_id, db.select({ id: weavers.id }).from(weavers).where(or(...states.map((s) => ilike(weavers.location, like(s)))))));
  const min = q.get('minPrice'), max = q.get('maxPrice');
  if (min && Number(min) >= 0) cond.push(gte(products.price, String(Number(min))));
  if (max && Number(max) >= 0) cond.push(lte(products.price, String(Number(max))));
  if (q.get('available') === 'true') cond.push(eq(products.availability, true));
  if (q.get('available') === 'false') cond.push(eq(products.availability, false));

  const sort = (q.get('sort') || 'newest').replace('-', '_');
  const order = sort === 'price_asc' ? [asc(products.price), asc(products.id)]
    : sort === 'price_desc' ? [desc(products.price), asc(products.id)]
    : [desc(products.created_at), asc(products.id)];

  const where = and(...cond);
  const [rows, [{ n }]] = await Promise.all([
    db.query.products.findMany({ where, orderBy: order, limit: pageSize, offset: (page - 1) * pageSize, with: productWith }),
    db.select({ n: count() }).from(products).where(where),
  ]);
  return { items: rows.map((r) => productCard(r as ProductRow)), page, pageSize, total: Number(n) };
}

export async function getProduct(slug: string, preview = false) {
  const p = await productRow(preview ? eq(products.slug, slug) : and(eq(products.slug, slug), eq(products.status, PUBLISHED)));
  return p ? productDetail(p) : null;
}

export async function relatedProducts(slug: string, limit = 4) {
  const db = await getDb();
  const me = await db.query.products.findFirst({ where: eq(products.slug, slug) });
  if (!me) return [];
  const rows = await db.query.products.findMany({
    where: and(eq(products.status, PUBLISHED), ne(products.id, me.id)),
    orderBy: [desc(sql`(coalesce(${products.weaver_id} = ${me.weaver_id}, false))::int * 2 + (coalesce(${products.category_id} = ${me.category_id}, false))::int`), desc(products.created_at)],
    limit, with: productWith,
  });
  return rows.map((r) => productCard(r as ProductRow));
}

/* ---- people ---- */
async function gallery(ownerId: string) {
  const db = await getDb();
  const rows = await db.query.profileMedia.findMany({ where: eq(profileMedia.owner_id, ownerId), orderBy: [asc(profileMedia.sort_order)], with: { media: true } });
  return rows.map((r) => ({ url: r.media.url, alt: r.media.alt_text || '' }));
}
async function productsOf(col: typeof products.weaver_id | typeof products.designer_id, id: string) {
  const db = await getDb();
  const rows = await db.query.products.findMany({ where: and(eq(col, id), eq(products.status, PUBLISHED)), orderBy: [desc(products.created_at)], with: productWith });
  return rows.map((r) => productCard(r as ProductRow));
}
async function productCounts(col: typeof products.weaver_id | typeof products.designer_id) {
  const db = await getDb();
  const rows = await db.select({ id: col, n: count() }).from(products).where(eq(products.status, PUBLISHED)).groupBy(col);
  return new Map(rows.map((r) => [r.id, Number(r.n)]));
}

type WeaverRow = typeof weavers.$inferSelect & { profile: { url: string } | null };
const weaverCard = (w: WeaverRow, pieces = 0) => ({
  id: w.id, slug: w.slug, name: w.name, location: w.location, state: stateOf(w.location), primaryCraft: w.primary_craft,
  shortDescription: w.short_description, image: w.profile?.url || null, pieces,
});
export type WeaverCardView = ReturnType<typeof weaverCard>;

type DesignerRow = typeof designers.$inferSelect & { profile: { url: string } | null };
const designerCard = (d: DesignerRow, pieces = 0) => ({
  id: d.id, slug: d.slug, name: d.name, location: d.location, specialization: d.specialization,
  shortDescription: d.short_description, image: d.profile?.url || null, pieces,
});
export type DesignerCardView = ReturnType<typeof designerCard>;

export async function listWeavers(q: URLSearchParams): Promise<Paged<WeaverCardView>> {
  const db = await getDb();
  const page = int(q.get('page'), 1, 10000), pageSize = int(q.get('pageSize'), 9, 100);
  const cond: (SQL | undefined)[] = [eq(weavers.status, PUBLISHED)];
  const term = q.get('query')?.trim().slice(0, 100), loc = q.get('location')?.trim(), craft = q.get('craft')?.trim();
  if (term) cond.push(ilike(weavers.name, like(term)));
  if (loc) cond.push(ilike(weavers.location, like(loc)));
  if (craft) cond.push(or(ilike(weavers.primary_craft, like(craft)), sql`${weavers.tags}::text ilike ${like(craft)}`));
  const where = and(...cond);
  const [rows, [{ n }], pieces] = await Promise.all([
    db.query.weavers.findMany({ where, with: { profile: true }, orderBy: [desc(weavers.featured), asc(weavers.name), asc(weavers.id)], limit: pageSize, offset: (page - 1) * pageSize }),
    db.select({ n: count() }).from(weavers).where(where), productCounts(products.weaver_id),
  ]);
  return { items: rows.map((w) => weaverCard(w, pieces.get(w.id))), page, pageSize, total: Number(n) };
}

export async function getWeaver(slug: string, preview = false) {
  const db = await getDb();
  const w = await db.query.weavers.findFirst({ where: preview ? eq(weavers.slug, slug) : and(eq(weavers.slug, slug), eq(weavers.status, PUBLISHED)), with: { profile: true } });
  if (!w) return null;
  const [pics, items] = await Promise.all([gallery(w.id), productsOf(products.weaver_id, w.id)]);
  return { ...weaverCard(w, items.length), status: w.status, biography: w.biography, background: w.background, craftTradition: w.craft_tradition, tags: w.tags, gallery: pics, products: items };
}

export async function listDesigners(q: URLSearchParams): Promise<Paged<DesignerCardView>> {
  const db = await getDb();
  const page = int(q.get('page'), 1, 10000), pageSize = int(q.get('pageSize'), 9, 100);
  const cond: (SQL | undefined)[] = [eq(designers.status, PUBLISHED)];
  const term = q.get('query')?.trim().slice(0, 100), spec = q.get('specialization')?.trim(), loc = q.get('location')?.trim();
  if (term) cond.push(ilike(designers.name, like(term)));
  if (spec) cond.push(or(ilike(designers.specialization, like(spec)), sql`${designers.tags}::text ilike ${like(spec)}`));
  if (loc) cond.push(ilike(designers.location, like(loc)));
  const where = and(...cond);
  const [rows, [{ n }], pieces] = await Promise.all([
    db.query.designers.findMany({ where, with: { profile: true }, orderBy: [desc(designers.featured), asc(designers.name), asc(designers.id)], limit: pageSize, offset: (page - 1) * pageSize }),
    db.select({ n: count() }).from(designers).where(where), productCounts(products.designer_id),
  ]);
  return { items: rows.map((d) => designerCard(d, pieces.get(d.id))), page, pageSize, total: Number(n) };
}

export async function getDesigner(slug: string, preview = false) {
  const db = await getDb();
  const d = await db.query.designers.findFirst({ where: preview ? eq(designers.slug, slug) : and(eq(designers.slug, slug), eq(designers.status, PUBLISHED)), with: { profile: true } });
  if (!d) return null;
  const [pics, items] = await Promise.all([gallery(d.id), productsOf(products.designer_id, d.id)]);
  return { ...designerCard(d, items.length), status: d.status, biography: d.biography, designPhilosophy: d.design_philosophy, tags: d.tags, gallery: pics, products: items };
}

/* ---- taxonomy, filters, home ---- */
export async function listCategories() {
  const db = await getDb();
  const [rows, counts] = await Promise.all([
    db.query.categories.findMany({ where: eq(categories.is_active, true), orderBy: [asc(categories.created_at), asc(categories.name)], with: { image: true } }),
    db.select({ id: products.category_id, n: count() }).from(products).where(eq(products.status, PUBLISHED)).groupBy(products.category_id),
  ]);
  const n = new Map(counts.map((c) => [c.id, Number(c.n)]));
  return rows.map((c) => ({ id: c.id, slug: c.slug, name: c.name, description: c.description, image: c.image?.url || null, count: n.get(c.id) || 0 }));
}
export type CategoryView = Awaited<ReturnType<typeof listCategories>>[number];

export async function productFacets() {
  const db = await getDb();
  const live = eq(products.status, PUBLISHED);
  const [cats, crafts, ws, ds, [range]] = await Promise.all([
    listCategories(),
    db.select({ name: products.craft, n: count() }).from(products).where(and(live, isNotNull(products.craft))).groupBy(products.craft).orderBy(asc(products.craft)),
    db.select({ slug: weavers.slug, name: weavers.name, location: weavers.location, n: count() }).from(products).innerJoin(weavers, eq(products.weaver_id, weavers.id)).where(and(live, eq(weavers.status, PUBLISHED))).groupBy(weavers.id).orderBy(asc(weavers.name)),
    db.select({ slug: designers.slug, name: designers.name, n: count() }).from(products).innerJoin(designers, eq(products.designer_id, designers.id)).where(and(live, eq(designers.status, PUBLISHED))).groupBy(designers.id).orderBy(asc(designers.name)),
    db.select({ min: sql<string>`min(${products.price})`, max: sql<string>`max(${products.price})` }).from(products).where(live),
  ]);
  const states = new Map<string, number>();
  ws.forEach((w) => { const s = stateOf(w.location); if (s) states.set(s, (states.get(s) || 0) + Number(w.n)); });
  return {
    categories: cats.filter((c) => c.count > 0).map((c) => ({ value: c.slug, label: c.name, count: c.count })),
    crafts: crafts.map((c) => ({ value: c.name!, label: c.name!, count: Number(c.n) })),
    weavers: ws.map((w) => ({ value: w.slug, label: w.name, count: Number(w.n) })),
    designers: ds.map((d) => ({ value: d.slug, label: d.name, count: Number(d.n) })),
    states: [...states].sort().map(([value, n]) => ({ value, label: value, count: n })),
    price: { min: Math.floor(Number(range?.min || 0)), max: Math.ceil(Number(range?.max || 0)) },
  };
}
export type Facets = Awaited<ReturnType<typeof productFacets>>;

export async function peopleFacets() {
  const db = await getDb();
  const [ws, ds] = await Promise.all([
    db.select({ location: weavers.location, craft: weavers.primary_craft }).from(weavers).where(eq(weavers.status, PUBLISHED)),
    db.select({ spec: designers.specialization, location: designers.location }).from(designers).where(eq(designers.status, PUBLISHED)),
  ]);
  const uniq = (a: (string | null)[]) => [...new Set(a.filter(Boolean) as string[])].sort();
  return { states: uniq(ws.map((w) => stateOf(w.location))), crafts: uniq(ws.map((w) => w.craft)), specializations: uniq(ds.map((d) => d.spec)), cities: uniq(ds.map((d) => d.location)) };
}

/** Featured + Published only. There is no manual rank, so the most recently updated record comes first. */
export async function homeContent() {
  const db = await getDb();
  const [ps, ws, ds, cats, wp, dp] = await Promise.all([
    db.query.products.findMany({ where: and(eq(products.status, PUBLISHED), eq(products.featured, true)), orderBy: [desc(products.updated_at), asc(products.id)], limit: 8, with: productWith }),
    db.query.weavers.findMany({ where: and(eq(weavers.status, PUBLISHED), eq(weavers.featured, true)), orderBy: [desc(weavers.updated_at), asc(weavers.id)], limit: 6, with: { profile: true } }),
    db.query.designers.findMany({ where: and(eq(designers.status, PUBLISHED), eq(designers.featured, true)), orderBy: [desc(designers.updated_at), asc(designers.id)], limit: 3, with: { profile: true } }),
    listCategories(), productCounts(products.weaver_id), productCounts(products.designer_id),
  ]);
  return {
    products: ps.map((r) => productCard(r as ProductRow)),
    weavers: ws.map((w) => weaverCard(w, wp.get(w.id))),
    designers: ds.map((d) => designerCard(d, dp.get(d.id))),
    categories: cats.filter((c) => c.count > 0),
  };
}
