/** Calls the real route handlers against a throwaway database, so your own data is never touched. */
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import bcrypt from 'bcryptjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wow-test-'));
process.env.PG_DATA_DIR = path.join(dir, 'pg');
process.env.UPLOADS_DIR = path.join(dir, 'uploads');
process.env.ADMIN_SECRET = 'test-only';

const EMAIL = 'admin@example.test', PASS = 'throwaway-pass';
let token = '', client: { close(): Promise<void> };
type H = (req: Request, ctx: { params: any }) => Promise<Response>;
let R: Record<string, any>;

const req = (method: string, body?: unknown, t = token) => new Request('http://test.localhost/', { method, headers: { authorization: `Bearer ${t || 'none.none'}`, ...(body instanceof FormData ? {} : { 'content-type': 'application/json' }) }, body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body) });
const hit = async (h: H, r: Request, params = {}) => { const res = await h(r, { params }); return { status: res.status, body: await res.json() }; };
const create = (entity: string, body: unknown) => hit(R.entity.POST, req('POST', body), { entity });
const patch = (entity: string, id: string, body: unknown) => hit(R.one.PATCH, req('PATCH', body), { entity, id });
const act = (entity: string, id: string, action: string) => hit(R.act.POST, req('POST'), { entity, id, action });
const products = (qs = '') => hit(R.products.GET, new Request(`http://test.localhost/?${qs}`));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const upload = (bytes: Buffer, name: string, t = token) => { const f = new FormData(); f.set('file', new File([new Uint8Array(bytes)], name, { type: 'image/png' })); return hit(R.media.POST, req('POST', f, t)); };

before(async () => {
  const { openDb } = await import('../src/db/index');
  const { admins } = await import('../src/db/schema');
  const o = await openDb(); client = o.client as any;
  await o.db.insert(admins).values({ id: 'a1', email: EMAIL, password: await bcrypt.hash(PASS, 4) });
  const at = '../src/app/api/v1/';
  R = {
    login: await import(`${at}admin/login/route`), logout: await import(`${at}admin/logout/route`), media: await import(`${at}admin/media/route`), metrics: await import(`${at}admin/metrics/route`),
    entity: await import(`${at}admin/[entity]/route`), one: await import(`${at}admin/[entity]/[id]/route`), act: await import(`${at}admin/[entity]/[id]/[action]/route`),
    products: await import(`${at}products/route`), product: await import(`${at}products/[slug]/route`), weavers: await import(`${at}weavers/route`), weaver: await import(`${at}weavers/[slug]/route`), categories: await import(`${at}categories/route`), designers: await import(`${at}designers/route`),
    file: await import('../src/app/uploads/[file]/route'),
  };
});
after(async () => { await client.close(); fs.rmSync(dir, { recursive: true, force: true }); });

test('sign in', async () => {
  assert.equal((await hit(R.login.POST, req('POST', { email: '', password: '' }))).status, 400);
  const bad = await hit(R.login.POST, req('POST', { email: EMAIL, password: 'nope' }));
  assert.equal(bad.status, 401); assert.equal(bad.body.error.code, 'UNAUTHENTICATED'); assert.match(bad.body.error.requestId, /^req_/);
  const res: Response = await R.login.POST(req('POST', { email: EMAIL.toUpperCase(), password: PASS }), { params: {} });
  const cookie = res.headers.get('set-cookie')!;
  assert.match(cookie, /HttpOnly/i); assert.match(cookie, /SameSite=lax/i);
  token = decodeURIComponent(/admin_session=([^;]+)/.exec(cookie)![1]);
});

test('every admin route refuses visitors', async () => {
  const none = (h: H, m: string, p = {}) => hit(h, req(m, m === 'GET' ? undefined : {}, 'none.none'), p);
  const all = await Promise.all([none(R.entity.GET, 'GET', { entity: 'products' }), none(R.entity.POST, 'POST', { entity: 'weavers' }), none(R.one.GET, 'GET', { entity: 'products', id: 'x' }), none(R.one.PATCH, 'PATCH', { entity: 'products', id: 'x' }), none(R.act.POST, 'POST', { entity: 'products', id: 'x', action: 'publish' }), none(R.metrics.GET, 'GET'), upload(PNG, 'a.png', 'none.none')]);
  assert.deepEqual(all.map((r) => r.status), all.map(() => 401));
});

let cat = '', weaver = '', product = '', pic = '';
test('uploads: real images only, and served back', async () => {
  assert.equal((await upload(Buffer.from('<script>'), 'x.png')).status, 415);
  assert.equal((await upload(PNG, 'x.exe')).status, 415);
  assert.equal((await upload(Buffer.concat([PNG, Buffer.alloc(10 * 1024 * 1024)]), 'big.png')).status, 413);
  const ok = await upload(PNG, 'ok.png');
  assert.equal(ok.status, 201); pic = ok.body.id;
  const f: Response = await R.file.GET(new Request('http://test.localhost'), { params: { file: ok.body.url.split('/').pop() } });
  assert.equal(f.headers.get('content-type'), 'image/png');
  assert.equal((await R.file.GET(new Request('http://test.localhost'), { params: { file: '../../.env' } })).status, 404);
});

test('the main journey: draft, publish, discover', async () => {
  cat = (await create('categories', { name: 'Sarees' })).body.id;
  const w = await create('weavers', { name: 'Demo Weaver' });
  assert.equal(w.status, 201); assert.equal(w.body.status, 'DRAFT'); assert.equal(w.body.slug, 'demo-weaver'); weaver = w.body.id;
  assert.equal((await hit(R.weaver.GET, req('GET'), { slug: 'demo-weaver' })).status, 404);
  const early = await act('weavers', weaver, 'publish');
  assert.equal(early.status, 400); assert.deepEqual(Object.keys(early.body.error.fields).sort(), ['location', 'primaryCraft', 'profileMediaId']);

  const p = await create('products', { name: 'Demo Ikat Saree', sku: 'demo-1', price: '4500', categoryId: cat, weaverId: weaver, craft: 'Ikat', images: [{ mediaId: pic }], variants: [{ sku: 'demo-1-a', attributes: { size: 'S' }, stockQty: 2 }] });
  product = p.body.id; assert.equal(p.body.images[0].isPrimary, true);
  assert.ok((await act('products', product, 'publish')).body.error.fields.weaverId, 'weaver must be published first');

  assert.equal((await patch('weavers', weaver, { location: 'Pochampally, Telangana', primaryCraft: 'Ikat', profileMediaId: pic })).status, 200);
  assert.equal((await act('weavers', weaver, 'publish')).body.status, 'PUBLISHED');
  assert.equal((await products()).body.total, 0);
  assert.equal((await act('products', product, 'publish')).body.status, 'PUBLISHED');
  const pdp = await hit(R.product.GET, req('GET'), { slug: 'demo-ikat-saree' });
  assert.equal(pdp.status, 200); assert.equal(pdp.body.weaver.slug, 'demo-weaver'); assert.equal(pdp.body.variants[0].attributes.size, 'S');
  assert.equal((await hit(R.weaver.GET, req('GET'), { slug: 'demo-weaver' })).body.products.length, 1);
  assert.equal((await hit(R.weavers.GET, new Request('http://test.localhost/?query=DEMO&location=telangana&craft=ikat'))).body.total, 1);
});

test('published records stay complete and linked', async () => {
  const strip = await patch('products', product, { price: null });
  assert.equal(strip.status, 400); assert.ok(strip.body.error.fields.price);
  assert.equal((await hit(R.product.GET, req('GET'), { slug: 'demo-ikat-saree' })).body.price, '4500.00', 'failed edit is rolled back');
  assert.equal((await patch('products', product, { slug: 'other' })).status, 409);
  assert.equal((await act('weavers', weaver, 'archive')).status, 409);
  assert.equal((await act('weavers', weaver, 'unpublish')).status, 409);
  assert.equal((await patch('categories', cat, { isActive: false })).status, 409);
  const dup = await create('products', { name: 'Copy', sku: 'DEMO-1' });
  assert.equal(dup.status, 409); assert.ok(dup.body.error.fields.sku);
  assert.equal((await create('weavers', { name: 'Demo Weaver' })).body.slug, 'demo-weaver-2');
  assert.equal((await patch('products', 'missing', { name: 'x' })).status, 404);
});

test('browse: search, filters, sort and pages combine', async () => {
  for (const [name, price, availability] of [['Cotton 100% Gamcha', '900', true], ['Silk Dupatta', '7000', false]] as const) {
    const r = await create('products', { name, sku: name, price, availability, categoryId: cat, weaverId: weaver, craft: 'Plain', images: [{ mediaId: pic }] });
    assert.equal((await act('products', r.body.id, 'publish')).status, 200);
  }
  const names = async (q: string) => (await products(q)).body.items.map((i: any) => i.name);
  assert.deepEqual(await names('sort=price_asc'), ['Cotton 100% Gamcha', 'Demo Ikat Saree', 'Silk Dupatta']);
  assert.deepEqual(await names('sort=price_desc&available=true'), ['Demo Ikat Saree', 'Cotton 100% Gamcha']);
  assert.deepEqual(await names('query=IKAT'), ['Demo Ikat Saree']);
  assert.deepEqual(await names('query=100%25'), ['Cotton 100% Gamcha']);
  assert.equal((await names('query=%20%20')).length, 3);
  assert.deepEqual(await names('minPrice=1000&maxPrice=5000&category=sarees&weaver=demo-weaver&craft=ikat'), ['Demo Ikat Saree']);
  assert.deepEqual(await names("query='; DROP TABLE products;--"), []);
  const pg = (await products('pageSize=2&page=2')).body;
  assert.deepEqual([pg.items.length, pg.page, pg.pageSize, pg.total], [1, 2, 2, 3]);
  assert.equal((await products('pageSize=9999&page=-4&minPrice=abc')).body.pageSize, 100);
});

test('unpublishing hides a product, then the weaver can be archived', async () => {
  for (const r of (await hit(R.entity.GET, req('GET'), { entity: 'products' })).body.items) if (r.status === 'PUBLISHED') await act('products', r.id, 'unpublish');
  assert.equal((await hit(R.product.GET, req('GET'), { slug: 'demo-ikat-saree' })).status, 404);
  assert.equal((await act('weavers', weaver, 'archive')).body.status, 'ARCHIVED');
  assert.equal((await act('weavers', weaver, 'publish')).status, 409);
  const m = (await hit(R.metrics.GET, req('GET'))).body;
  assert.deepEqual([m.totalWeavers, m.totalProducts, m.publishedProducts], [2, 3, 0]);
});

test('signing out ends the session on the server', async () => {
  const { currentAdmin, endSessions } = await import('../src/lib/auth');
  assert.ok(await currentAdmin(req('GET')));
  await endSessions('a1');
  assert.equal((await hit(R.metrics.GET, req('GET'))).status, 401);
});
