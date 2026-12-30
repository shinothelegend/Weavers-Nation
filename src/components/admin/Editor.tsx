'use client';
import Link from 'next/link';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Eye, Plus, Trash2 } from 'lucide-react';
import type { Entity } from '@/server/admin';
import { ApiFail, call } from './api';
import { ONE } from './AdminList';
import { Status } from './Status';
import { Uploader, type Pic } from './Uploader';

type Opt = { id: string; name: string; status: string };
type Kind = 'text' | 'area' | 'long' | 'tags' | 'select' | 'price';
interface Field { k: string; label: string; kind?: Kind; max?: number; need?: boolean; hint?: string; list?: string[] }
interface Variant { id?: string; sku: string; name: string; value: string; extra: Record<string, string>; priceOverride: string; stockQty: string; available: boolean }

/* `need` marks what publishing asks for. Drafts only need a name. */
const FIELDS: Record<Entity, [string, Field[]][]> = {
  weavers: [
    ['Weaver', [{ k: 'name', label: 'Name', need: true, max: 150 }, { k: 'location', label: 'Town, State', need: true, max: 160, hint: 'For example: Pochampally, Telangana' }, { k: 'primaryCraft', label: 'Primary craft', need: true, max: 120 }, { k: 'tags', label: 'Tags', kind: 'tags', hint: 'Separate with commas' }]],
    ['Story', [{ k: 'shortDescription', label: 'One-line introduction', kind: 'area', max: 280 }, { k: 'biography', label: 'Biography', kind: 'long', max: 12000 }, { k: 'craftTradition', label: 'Craft tradition', kind: 'long', max: 12000 }, { k: 'background', label: 'Background', kind: 'area', max: 12000 }]],
  ],
  designers: [
    ['Designer', [{ k: 'name', label: 'Name', need: true, max: 150 }, { k: 'specialization', label: 'Specialization', need: true, max: 160 }, { k: 'location', label: 'City, State', max: 160 }, { k: 'tags', label: 'Tags', kind: 'tags', hint: 'Separate with commas' }]],
    ['Story', [{ k: 'shortDescription', label: 'One-line introduction', kind: 'area', max: 280 }, { k: 'biography', label: 'Biography', kind: 'long', max: 12000 }, { k: 'designPhilosophy', label: 'Design philosophy', kind: 'area', max: 12000 }]],
  ],
  products: [
    ['Product', [{ k: 'name', label: 'Name', need: true, max: 180 }, { k: 'sku', label: 'SKU', need: true, max: 80 }, { k: 'price', label: 'Price (₹)', kind: 'price', need: true }, { k: 'categoryId', label: 'Category', kind: 'select', need: true }, { k: 'weaverId', label: 'Weaver', kind: 'select', need: true }, { k: 'designerId', label: 'Designer', kind: 'select' }, { k: 'craft', label: 'Craft', max: 120 }]],
    ['Description', [{ k: 'shortDescription', label: 'Short description', kind: 'area', max: 300 }, { k: 'description', label: 'Full description', kind: 'long', max: 12000 }, { k: 'provenance', label: 'Where it was woven', kind: 'area', max: 12000 }]],
    ['Details', [{ k: 'a.material', label: 'Material', max: 200 }, { k: 'a.color', label: 'Colour', max: 120 }, { k: 'a.dimensions', label: 'Size', max: 200 }, { k: 'a.weave', label: 'Weave', max: 200 }, { k: 'a.origin', label: 'Origin', max: 200 }, { k: 'a.care', label: 'Care', max: 400 }]],
  ],
  categories: [['Category', [{ k: 'name', label: 'Name', need: true, max: 120 }, { k: 'description', label: 'Description', kind: 'area', max: 2000 }]]],
};

type Values = Record<string, any>;
function toValues(entity: Entity, r: any): Values {
  const v: Values = { slug: r?.slug || '', featured: !!r?.featured };
  for (const [, fs] of FIELDS[entity]) for (const f of fs) v[f.k] = f.kind === 'tags' ? (r?.tags || []).join(', ') : f.k.startsWith('a.') ? r?.attributes?.[f.k.slice(2)] || '' : f.k === 'price' && r?.price ? String(Number(r.price)) : r?.[f.k] || '';
  if (entity === 'products') {
    v.availability = r ? !!r.availability : true;
    v.images = (r?.images || []) as Pic[];
    v.variants = (r?.variants || []).map((x: any): Variant => { const [[name, value] = ['', ''], ...rest] = Object.entries(x.attributes as Record<string, string>); return { id: x.id, sku: x.sku, name, value, extra: Object.fromEntries(rest), priceOverride: x.priceOverride ? String(Number(x.priceOverride)) : '', stockQty: x.stockQty ?? '', available: x.available }; });
  } else if (entity === 'categories') { v.isActive = r ? r.isActive : true; v.cover = (r?.image ? [{ mediaId: r.image.id, url: r.image.url }] : []) as Pic[]; }
  else { v.cover = (r?.profile ? [{ mediaId: r.profile.id, url: r.profile.url }] : []) as Pic[]; v.gallery = (r?.gallery || []) as Pic[]; }
  return v;
}
function toBody(entity: Entity, v: Values) {
  const b: Values = { slug: v.slug || null };
  for (const [, fs] of FIELDS[entity]) for (const f of fs) {
    if (f.kind === 'tags') b.tags = String(v.tags).split(',').map((s) => s.trim()).filter(Boolean);
    else if (f.k.startsWith('a.')) (b.attributes ??= {})[f.k.slice(2)] = v[f.k];
    else b[f.k] = f.k === 'name' ? v.name : v[f.k] || null;
  }
  if (entity === 'products') Object.assign(b, { featured: v.featured, availability: v.availability, currencyCode: 'INR', images: v.images.map((p: Pic) => ({ mediaId: p.mediaId, isPrimary: !!p.isPrimary })), variants: v.variants.map((x: Variant) => ({ id: x.id, sku: x.sku, attributes: { [x.name || 'option']: x.value, ...x.extra }, priceOverride: x.priceOverride || null, stockQty: x.stockQty === '' ? null : x.stockQty, available: x.available })) });
  else if (entity === 'categories') Object.assign(b, { isActive: v.isActive, imageMediaId: v.cover[0]?.mediaId || null });
  else Object.assign(b, { featured: v.featured, profileMediaId: v.cover[0]?.mediaId || null, galleryMediaIds: v.gallery.map((p: Pic) => p.mediaId) });
  return b;
}

function Input({ f, v, set, error, options }: { f: Field; v: string; set: (s: string) => void; error?: string; options?: Opt[] }) {
  const id = useId();
  const long = f.kind === 'area' || f.kind === 'long';
  const p = { id, value: v, 'aria-invalid': !!error, 'aria-describedby': error ? `${id}-e` : f.hint ? `${id}-h` : undefined, className: 'field', onChange: (e: any) => set(e.target.value) };
  return (
    <div className={long ? 'sm:col-span-2' : ''} data-error={error ? '' : undefined}>
      <label htmlFor={id} className="mb-1.5 flex justify-between font-semibold text-navy"><span>{f.label}{f.need && <span className="font-normal text-navy-soft"> (needed to publish)</span>}</span>{long && f.max! < 1000 && <span className="tnum font-normal text-navy-soft">{v.length}/{f.max}</span>}</label>
      {f.kind === 'select' ? <select {...p}><option value="">{f.need ? 'Choose…' : 'None'}</option>{options!.map((o) => <option key={o.id} value={o.id}>{o.name}{['PUBLISHED', 'ACTIVE'].includes(o.status) ? '' : ` (${o.status.toLowerCase()})`}</option>)}</select>
        : long ? <textarea {...p} rows={f.kind === 'long' ? 7 : 3} maxLength={f.max} /> : <input {...p} maxLength={f.max} inputMode={f.kind === 'price' ? 'decimal' : undefined} />}
      {error ? <p id={`${id}-e`} className="mt-1 font-semibold text-sindoor">{error}</p> : f.hint && <p id={`${id}-h`} className="mt-1 text-[.95rem] text-navy-soft">{f.hint}</p>}
    </div>
  );
}
const Check = ({ label, v, set }: { label: string; v: boolean; set: (b: boolean) => void }) => <label className="inline-flex min-h-[48px] cursor-pointer items-center gap-3 font-semibold text-navy"><input type="checkbox" checked={v} onChange={(e) => set(e.target.checked)} className="h-6 w-6 accent-navy" />{label}</label>;

export function Editor({ entity, record, options }: { entity: Entity; record: any; options: Record<string, Opt[]> }) {
  const [id, setId] = useState<string | null>(record?.id || null);
  const [slug, setSlug] = useState<string>(record?.slug || '');
  const [status, setStatus] = useState<string>(entity === 'categories' ? (record?.isActive === false ? 'INACTIVE' : 'ACTIVE') : record?.status || 'DRAFT');
  const start = useMemo(() => toValues(entity, record), [entity, record]);
  const [v, setV] = useState<Values>(start);
  const [saved, setSaved] = useState(JSON.stringify(start));
  const [busy, setBusy] = useState('');
  const [uploads, setUploads] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const dirty = JSON.stringify(v) !== saved;
  const isCat = entity === 'categories', isProd = entity === 'products';
  const set = (k: string) => (x: any) => { setV((o) => ({ ...o, [k]: typeof x === 'function' ? x(o[k]) : x })); setErrors((e) => { const { [k]: _, ...r } = e; return r; }); if (note?.ok) setNote(null); };

  useEffect(() => {
    if (!dirty) return;
    const leave = (e: BeforeUnloadEvent) => e.preventDefault();
    const click = (e: MouseEvent) => { const a = (e.target as Element).closest?.('a'); if (a && !a.target && !confirm('Leave without saving your changes?')) { e.preventDefault(); e.stopPropagation(); } };
    addEventListener('beforeunload', leave); document.addEventListener('click', click, true);
    return () => { removeEventListener('beforeunload', leave); document.removeEventListener('click', click, true); };
  }, [dirty]);

  const fail = (e: ApiFail) => {
    const f = { ...e.fields }; if (f.profileMediaId || f.imageMediaId) f.cover = f.profileMediaId || f.imageMediaId;
    if (f.galleryMediaIds) f.gallery = f.galleryMediaIds;
    setErrors(f); setNote({ ok: false, text: e.message });
    requestAnimationFrame(() => { const el = form.current?.querySelector('[data-error]'); el?.scrollIntoView({ block: 'center', behavior: 'smooth' }); el?.querySelector<HTMLElement>('input,select,textarea,button')?.focus({ preventScroll: true }); });
  };
  const take = (r: any) => { const n = toValues(entity, r); setV(n); setSaved(JSON.stringify(n)); setSlug(r.slug); setStatus(isCat ? (r.isActive ? 'ACTIVE' : 'INACTIVE') : r.status); setErrors({}); };
  const save = async (): Promise<string> => {
    if (!String(v.name).trim()) throw new ApiFail('Give it a name first.', 400, { name: 'Name is required.' });
    if (id && !dirty) return id;
    const r = await call(id ? `${entity}/${id}` : entity, { method: id ? 'PATCH' : 'POST', json: toBody(entity, v) });
    take(r);
    if (!id) { setId(r.id); history.replaceState(null, '', `/admin/${entity}/${r.id}`); }
    return r.id;
  };
  const run = async (name: string, job: () => Promise<string>) => {
    if (busy) return; setBusy(name); setNote(null);
    try { setNote({ ok: true, text: await job() }); } catch (e) { fail(e instanceof ApiFail ? e : new ApiFail('Something went wrong. Please try again.', 0)); }
    setBusy('');
  };
  const act = (a: 'publish' | 'unpublish' | 'archive', done: string) => run(a, async () => {
    const rid = a === 'archive' && id ? id : await save();
    const r = await call(`${entity}/${rid}/${a}`, { method: 'POST' });
    if (a === 'archive') setStatus(r.status); else take(r);
    return done;
  });
  const off = !!busy || uploads > 0;
  const live = status === 'PUBLISHED';
  const setVar = (i: number, p: Partial<Variant>) => set('variants')((all: Variant[]) => all.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const h2 = 'mb-5 text-[1.35rem] font-bold text-navy';
  return (
    <form ref={form} noValidate onSubmit={(e) => { e.preventDefault(); run('save', async () => { await save(); return 'Saved.'; }); }} className="max-w-[920px]">
      <Link href={`/admin/${entity}`} className="inline-flex min-h-[44px] items-center gap-2 font-semibold capitalize text-navy hover:underline"><ArrowLeft size={18} strokeWidth={2.4} />{entity}</Link>
      <div className="mb-8 mt-1 flex flex-wrap items-center gap-4"><h1 className="font-display text-[2.1rem] leading-tight text-navy">{v.name || `New ${ONE[entity]}`}</h1><Status s={status} /></div>

      <section className="mb-12 space-y-7"><h2 className={h2}>Photos</h2>
        {isProd ? <Box e={errors.images}><Uploader label="Product photos" pics={v.images} onChange={set('images')} max={12} primary error={errors.images} alt={v.name} onBusy={(d) => setUploads((n) => n + d)} /></Box>
          : <><Box e={errors.cover}><Uploader label={isCat ? 'Category photo' : 'Profile photo (needed to publish)'} pics={v.cover} onChange={set('cover')} error={errors.cover} alt={v.name} onBusy={(d) => setUploads((n) => n + d)} /></Box>
            {!isCat && <Uploader label="Gallery" pics={v.gallery} onChange={set('gallery')} max={12} error={errors.gallery} alt={v.name} onBusy={(d) => setUploads((n) => n + d)} />}</>}
      </section>

      {FIELDS[entity].map(([title, fs]) => <section key={title} className="mb-12"><h2 className={h2}>{title}</h2><div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">{fs.map((f) => <Input key={f.k} f={f} v={v[f.k]} set={set(f.k)} error={errors[f.k.startsWith('a.') ? 'attributes' : f.k]} options={options[f.k]} />)}</div></section>)}

      {isProd && (
        <section className="mb-12"><h2 className={h2}>Options</h2>
          <Box e={errors.variants}>
            <ul className="space-y-4">{(v.variants as Variant[]).map((x, i) => (
              <li key={i} data-testid="variant" className="grid items-end gap-3 rounded-card bg-khadi p-4 sm:grid-cols-[1fr_1.4fr_1.2fr] lg:grid-cols-[1fr_1.4fr_1.3fr_.9fr_.7fr]">
                {([['name', 'Type', 'size'], ['value', 'Value', '2.5 m'], ['sku', 'Option SKU', ''], ['priceOverride', 'Price (₹)', 'Same'], ['stockQty', 'Stock', 'Any']] as const).map(([k, l, ph]) => <label key={k} className="font-semibold text-navy">{l}<input className="field mt-1 font-normal text-ink" value={x[k]} placeholder={ph} inputMode={k === 'stockQty' ? 'numeric' : k === 'priceOverride' ? 'decimal' : undefined} onChange={(e) => setVar(i, { [k]: e.target.value })} /></label>)}
                <div className="flex items-center justify-between sm:col-span-3 lg:col-span-5"><Check label="Available" v={x.available} set={(b) => setVar(i, { available: b })} />{Object.keys(x.extra).length > 0 && <span>{Object.entries(x.extra).map(([k, z]) => `${k}: ${z}`).join(', ')}</span>}<button type="button" onClick={() => set('variants')((a: Variant[]) => a.filter((_, k) => k !== i))} className="inline-flex min-h-[44px] items-center gap-2 px-2 font-semibold text-sindoor"><Trash2 size={18} />Remove option</button></div>
              </li>))}</ul>
            {errors.variants && <p className="mt-3 font-semibold text-sindoor">{errors.variants}</p>}
            <button type="button" className="btn-line mt-4" onClick={() => set('variants')((a: Variant[]) => [...a, { sku: v.sku ? `${v.sku}-${String.fromCharCode(65 + a.length)}` : '', name: a[a.length - 1]?.name || '', value: '', extra: {}, priceOverride: '', stockQty: '', available: true }])}><Plus size={18} strokeWidth={2.5} />Add option</button>
          </Box>
        </section>
      )}

      <section className="mb-10"><h2 className={h2}>Settings</h2>
        <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <Input f={{ k: 'slug', label: 'Web address', max: 160, hint: live ? 'Locked while published, so shared links keep working.' : 'Leave empty to make one from the name.' }} v={v.slug} set={set('slug')} error={errors.slug} />
          <div className="flex flex-col sm:pt-6">{isProd && <Check label="Ready to buy" v={v.availability} set={set('availability')} />}{isCat ? <Check label="Active (shown in the shop)" v={v.isActive} set={set('isActive')} /> : <Check label="Feature on the home page" v={v.featured} set={set('featured')} />}</div>
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-30 bg-white shadow-bar lg:left-[250px]">
        <div className="flex max-w-[1000px] flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-8 lg:px-12">
          <button type="submit" disabled={off || (!dirty && !!id)} className={isCat ? 'btn-navy' : 'btn-line'}>{busy === 'save' ? 'Saving…' : live ? 'Save changes' : isCat ? 'Save category' : 'Save draft'}</button>
          {!isCat && status === 'DRAFT' && <button type="button" disabled={off} onClick={() => act('publish', 'Published. Customers can see it now.')} className="btn-navy">{busy === 'publish' ? 'Publishing…' : 'Publish'}</button>}
          {!isCat && live && <button type="button" disabled={off} onClick={() => act('unpublish', 'Unpublished. It is a draft again.')} className="btn-line">Unpublish</button>}
          {!isCat && status === 'ARCHIVED' && <button type="button" disabled={off} onClick={() => act('unpublish', 'Restored as a draft.')} className="btn-navy">Restore to draft</button>}
          {!isCat && id && status !== 'ARCHIVED' && <button type="button" disabled={off} onClick={() => { if (confirm(`Archive this ${ONE[entity]}? It will be hidden from the shop. You can restore it later.`)) act('archive', 'Archived.'); }} className="min-h-[48px] px-3 font-semibold text-sindoor hover:underline">Archive</button>}
          {!isCat && id && <a href={`/${entity}/${slug}?preview=1`} target="_blank" className="inline-flex min-h-[48px] items-center gap-2 px-3 font-semibold text-navy hover:underline"><Eye size={19} />{live ? 'View' : 'Preview'}</a>}
          <p role="status" data-testid="save-state" className={`min-w-[150px] flex-1 font-semibold ${note && !note.ok ? 'text-sindoor' : note ? 'text-leaf' : 'text-navy-soft'}`}>{uploads ? 'Uploading photo…' : note?.text || (dirty ? 'Unsaved changes' : '')}</p>
        </div>
      </div>
    </form>
  );
}
const Box = ({ e, children }: { e?: string; children: React.ReactNode }) => <div data-error={e ? '' : undefined}>{children}</div>;
