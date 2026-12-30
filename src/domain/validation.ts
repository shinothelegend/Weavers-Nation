import { z } from 'zod';

/* Draft rules are loose (only a name is needed); publish rules below are strict. Both are shared by the API and tests. */

const clean = (s: string) => s.replace(/<[^>]*>/g, '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim();
const text = (max: number, label: string) =>
  z.string().transform(clean).pipe(z.string().max(max, `${label} can be at most ${max} characters.`)).transform((s) => s || null).nullable().optional();
const id = z.string().max(64).transform((s) => s.trim() || null).nullable().optional();
const tags = z.array(z.string().transform(clean).pipe(z.string().max(40))).max(20).transform((t) => [...new Set(t.filter(Boolean))]).optional();
const mediaIds = z.array(z.string().max(64)).max(24, 'A gallery can hold up to 24 images.').optional();
const name = (max: number) =>
  z.string({ required_error: 'Name is required.' }).transform(clean).pipe(z.string().min(1, 'Name is required.').max(max, `Name can be at most ${max} characters.`));
const price = z.union([z.string(), z.number()]).nullable().optional().transform((v, ctx) => {
  if (v === undefined) return undefined;
  if (v === null || String(v).trim() === '') return null;
  const s = String(v).replace(/[,\s₹]/g, '');
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(s)) {
    ctx.addIssue({ code: 'custom', message: 'Enter a price of 0 or more, with at most 2 decimals.' });
    return z.NEVER;
  }
  return s;
});

const profile = {
  slug: text(180, 'Web address'),
  location: text(160, 'Location'),
  shortDescription: text(280, 'Short description'),
  biography: text(12000, 'Biography'),
  tags,
  profileMediaId: id,
  galleryMediaIds: mediaIds,
  featured: z.boolean().optional(),
};

export const weaverSchema = z.object({
  name: name(150),
  ...profile,
  background: text(12000, 'Background'),
  craftTradition: text(12000, 'Craft tradition'),
  primaryCraft: text(120, 'Primary craft'),
});

export const designerSchema = z.object({
  name: name(150),
  ...profile,
  designPhilosophy: text(12000, 'Design philosophy'),
  specialization: text(160, 'Specialization'),
});

export const categorySchema = z.object({
  name: name(120),
  slug: text(160, 'Web address'),
  description: text(2000, 'Description'),
  imageMediaId: id,
  isActive: z.boolean().optional(),
});

export const variantSchema = z.object({
  id: id,
  sku: z.string().transform((s) => clean(s).toUpperCase()).pipe(z.string().min(1, 'Every option needs a SKU.').max(80)),
  attributes: z.record(z.string().max(40), z.string().max(80)).transform((a, ctx) => {
    const out = Object.fromEntries(Object.entries(a).map(([k, v]) => [clean(k).toLowerCase(), clean(v)]).filter(([k, v]) => k && v));
    if (!Object.keys(out).length) ctx.addIssue({ code: 'custom', message: 'Every option needs a value such as colour or size.' });
    return out as Record<string, string>;
  }),
  priceOverride: price,
  available: z.boolean().default(true),
  stockQty: z.union([z.number(), z.string()]).nullable().optional().transform((v, ctx) => {
    if (v === undefined || v === null || v === '') return null;
    const n = Number(v);
    if (!Number.isInteger(n) || n < 0) ctx.addIssue({ code: 'custom', message: 'Stock must be a whole number of 0 or more.' });
    return n;
  }),
});

export const productSchema = z.object({
  name: name(180),
  slug: text(200, 'Web address'),
  sku: z.string().transform((s) => clean(s).toUpperCase() || null).nullable().optional().refine((s) => !s || s.length <= 80, 'SKU can be at most 80 characters.'),
  shortDescription: text(300, 'Short description'),
  description: text(12000, 'Description'),
  provenance: text(12000, 'Provenance'),
  attributes: z.object({
    material: text(200, 'Material'), color: text(120, 'Colour'), dimensions: text(200, 'Dimensions'),
    weave: text(200, 'Weave'), origin: text(200, 'Origin'), care: text(400, 'Care'),
  }).partial().optional(),
  categoryId: id,
  craft: text(120, 'Craft'),
  price,
  currencyCode: z.string().regex(/^[A-Z]{3}$/, 'Use a 3-letter currency code such as INR.').optional(),
  availability: z.boolean().optional(),
  weaverId: id,
  designerId: id,
  featured: z.boolean().optional(),
  images: z.array(z.object({ mediaId: z.string().max(64), isPrimary: z.boolean().optional() })).max(12, 'A product can have up to 12 photos.').optional(),
  variants: z.array(variantSchema).max(40).optional().superRefine((vs, ctx) => {
    const seen = new Set<string>();
    vs?.forEach((v) => {
      if (seen.has(v.sku)) ctx.addIssue({ code: 'custom', message: `Option SKU ${v.sku} is used twice.` });
      seen.add(v.sku);
    });
  }),
});

export type FieldErrors = Record<string, string>;

export function zodFields(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const i of error.issues) out[String(i.path[0] ?? 'form')] ??= i.message;
  return out;
}

/* ---- Publish rules ---- */
const missing = (v: unknown) => v === null || v === undefined || (typeof v === 'string' && !v.trim());

export function weaverPublishErrors(w: { name?: string | null; slug?: string | null; profileMediaId?: string | null; location?: string | null; primaryCraft?: string | null }): FieldErrors {
  const f: FieldErrors = {};
  if (missing(w.name)) f.name = 'Name is required.';
  if (missing(w.slug)) f.slug = 'A web address is required.';
  if (missing(w.profileMediaId)) f.profileMediaId = 'A profile photo is required.';
  if (missing(w.location)) f.location = 'Location is required.';
  if (missing(w.primaryCraft)) f.primaryCraft = 'Primary craft is required.';
  return f;
}

export function designerPublishErrors(d: { name?: string | null; slug?: string | null; profileMediaId?: string | null; specialization?: string | null }): FieldErrors {
  const f: FieldErrors = {};
  if (missing(d.name)) f.name = 'Name is required.';
  if (missing(d.slug)) f.slug = 'A web address is required.';
  if (missing(d.profileMediaId)) f.profileMediaId = 'A profile photo is required.';
  if (missing(d.specialization)) f.specialization = 'Specialization is required.';
  return f;
}

export function productPublishErrors(p: {
  name?: string | null; slug?: string | null; sku?: string | null; price?: string | number | null; currencyCode?: string | null; availability?: boolean | null;
  category?: { isActive: boolean } | null; weaver?: { status: string } | null; primaryImages: number;
}): FieldErrors {
  const f: FieldErrors = {};
  if (missing(p.name)) f.name = 'Name is required.';
  if (missing(p.slug)) f.slug = 'A web address is required.';
  if (missing(p.sku)) f.sku = 'SKU is required.';
  if (missing(p.price) || !(Number(p.price) >= 0)) f.price = 'Price is required.';
  if (missing(p.currencyCode)) f.currencyCode = 'Currency is required.';
  if (p.availability === null || p.availability === undefined) f.availability = 'Availability is required.';
  if (!p.category) f.categoryId = 'Choose a category.';
  else if (!p.category.isActive) f.categoryId = 'This category is inactive. Choose an active one.';
  if (!p.weaver) f.weaverId = 'Choose the weaver who made this.';
  else if (p.weaver.status !== 'PUBLISHED') f.weaverId = 'This weaver is not published yet. Publish the weaver first.';
  if (p.primaryImages !== 1) f.images = 'One main photo is required.';
  return f;
}
