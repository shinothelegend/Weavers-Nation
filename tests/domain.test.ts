import test from 'node:test';
import assert from 'node:assert/strict';
import { slugify, uniqueSlug } from '../src/domain/slug';
import { formatPrice } from '../src/domain/money';
import { addLine, countItems, lineTotal, MAX_QTY, parseCart, removeLine, setQuantity, subtotal, type CartLine } from '../src/domain/cart';
import { canAddToCart, canChoose, findVariant, variantOptions, type Variant } from '../src/domain/variants';
import { categorySchema, productPublishErrors, productSchema, weaverPublishErrors, weaverSchema } from '../src/domain/validation';
import { sniff } from '../src/server/media';

test('slugs are lowercase, ascii and unique', async () => {
  assert.equal(slugify('  Kanjeevaram Silk — Crimson & Green! '), 'kanjeevaram-silk-crimson-and-green');
  const taken = new Set(['demo', 'demo-2']);
  assert.equal(await uniqueSlug('Demo', async (s) => taken.has(s)), 'demo-3');
});

test('prices use Indian grouping', () => {
  assert.equal(formatPrice('125000').replace(/\s/g, ''), '₹1,25,000');
  assert.equal(formatPrice('99.5').replace(/\s/g, ''), '₹99.50');
  assert.equal(formatPrice(null), '—');
});

const line = (o: Partial<CartLine> = {}) => ({ productId: 'p', variantId: null, slug: 's', name: 'N', image: null, weaver: null, variant: null, price: 1999.99, quantity: 1, ...o });
test('cart merges, totals exactly and keeps quantity in range', () => {
  let c = addLine([], line());
  c = addLine(c, line({ quantity: 2 }));
  assert.equal(c.length, 1);
  assert.equal(c[0].quantity, 3);
  assert.equal(lineTotal(c[0]), 5999.97);
  c = addLine(c, line({ variantId: 'v', price: 0.1 }));
  assert.equal(c.length, 2);
  assert.equal(subtotal(c), 6000.07);
  assert.equal(countItems(c), 4);
  assert.equal(setQuantity(c, c[0].key, 0)[0].quantity, 3);
  assert.equal(setQuantity(c, c[0].key, 999)[0].quantity, MAX_QTY);
  assert.equal(removeLine(c, c[0].key).length, 1);
});
test('a damaged saved cart does not break the page', () => {
  assert.deepEqual(parseCart('not json'), []);
  assert.deepEqual(parseCart('{"a":1}'), []);
  assert.equal(parseCart(JSON.stringify([{ productId: 'p', name: 'N', price: 5, quantity: -4 }, { price: 'x' }, null]))[0].quantity, 1);
});

const v = (id: string, attributes: Record<string, string>, o: Partial<Variant> = {}): Variant => ({ id, sku: id, attributes, priceOverride: null, available: true, stockQty: null, ...o });
const vs = [v('a', { size: 'S', dye: 'Red' }), v('b', { size: 'L', dye: 'Red' }, { stockQty: 0 }), v('c', { size: 'L', dye: 'Blue' })];
test('variants must be chosen in full and be in stock', () => {
  assert.deepEqual(variantOptions(vs), [{ name: 'size', values: ['S', 'L'] }, { name: 'dye', values: ['Red', 'Blue'] }]);
  assert.equal(findVariant(vs, { size: 'L' }), null);
  assert.equal(findVariant(vs, { size: 'L', dye: 'Blue' })?.id, 'c');
  assert.equal(canChoose(vs, { dye: 'Red' }, 'size', 'L'), false);
  assert.equal(canChoose(vs, { dye: 'Blue' }, 'size', 'L'), true);
  const p = { availability: true, variants: vs };
  assert.equal(canAddToCart(p, null), false);
  assert.equal(canAddToCart(p, vs[1]), false);
  assert.equal(canAddToCart(p, vs[2]), true);
  assert.equal(canAddToCart({ availability: false, variants: [] }, null), false);
});

test('publishing lists every missing field; drafts only need a name', () => {
  assert.deepEqual(Object.keys(weaverPublishErrors({ name: 'A', slug: 'a' })).sort(), ['location', 'primaryCraft', 'profileMediaId']);
  const f = productPublishErrors({ name: 'A', slug: 'a', price: null, currencyCode: 'INR', availability: true, category: { isActive: false }, weaver: { status: 'DRAFT' }, primaryImages: 0 });
  assert.deepEqual(Object.keys(f).sort(), ['categoryId', 'images', 'price', 'sku', 'weaverId']);
  assert.ok(weaverSchema.safeParse({ name: 'Only a name' }).success);
  assert.ok(!categorySchema.safeParse({ name: '  ' }).success);
});
test('product input is cleaned and checked', () => {
  const ok = productSchema.parse({ name: '<b>Saree</b>', sku: ' ab-1 ', price: '₹1,25,000' });
  assert.equal(ok.name, 'Saree'); assert.equal(ok.sku, 'AB-1'); assert.equal(ok.price, '125000');
  for (const price of ['-1', 'abc', '1.234']) assert.ok(!productSchema.safeParse({ name: 'x', price }).success, price);
  const dup = { sku: 'X', attributes: { size: 'S' } };
  assert.ok(!productSchema.safeParse({ name: 'x', variants: [dup, dup] }).success);
});
test('uploads are recognised by their bytes, not their name', () => {
  assert.equal(sniff(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0])), 'jpg');
  assert.equal(sniff(new TextEncoder().encode('RIFF1234WEBP')), 'webp');
  assert.equal(sniff(new TextEncoder().encode('<svg onload=alert(1)>')), null);
});
