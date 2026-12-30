'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { createContext, useContext, useEffect, useState, useTransition } from 'react';
import { ArrowUpDown, SlidersHorizontal, X } from 'lucide-react';
import type { Facets } from '@/server/catalog';
import type { Key, T } from '@/i18n/dict';
import { useLang } from '@/i18n/client';
import { formatPrice } from '@/domain/money';
import { withParams } from '@/lib/query';
import { Fold } from '@/components/ui/Fold';
import { Sheet } from '@/components/ui/Sheet';

const GROUPS: [string, Key, 'categories' | 'crafts' | 'states' | 'weavers' | 'designers'][] = [
  ['category', 'category', 'categories'], ['craft', 'craft', 'crafts'], ['state', 'state', 'states'], ['weaver', 'weaver', 'weavers'], ['designer', 'designer', 'designers'],
];
const name = (t: T, param: string, o: { value: string; label: string }) => (param === 'category' ? t.cat({ slug: o.value, name: o.label }) : o.label);
const split = (s: string | null) => (s || '').split(',').filter(Boolean);

const Busy = createContext<{ busy: boolean; set: (c: Record<string, string | null>) => void }>({ busy: false, set: () => {} });

/** Filters live in the URL, so a filtered page can be shared, refreshed and stepped back through. */
export function FilterProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter(), q = useSearchParams();
  const [busy, start] = useTransition();
  return <Busy.Provider value={{ busy, set: (c) => start(() => router.push(withParams('/products', q.toString(), c), { scroll: false })) }}>{children}</Busy.Provider>;
}
export function Results({ children }: { children: React.ReactNode }) {
  const { busy } = useContext(Busy);
  return <div aria-busy={busy} className={`transition-opacity duration-200 ${busy ? 'opacity-45' : ''}`}>{children}</div>;
}

function PriceRange({ min, max }: { min: number; max: number }) {
  const { t } = useLang(); const q = useSearchParams(); const { set } = useContext(Busy);
  const [lo, setLo] = useState(q.get('minPrice') || ''), [hi, setHi] = useState(q.get('maxPrice') || '');
  useEffect(() => { setLo(q.get('minPrice') || ''); setHi(q.get('maxPrice') || ''); }, [q]);
  const apply = () => { let a = lo, b = hi; if (a && b && Number(a) > Number(b)) [a, b] = [b, a]; if (a !== (q.get('minPrice') || '') || b !== (q.get('maxPrice') || '')) set({ minPrice: a || null, maxPrice: b || null }); };
  const inp = (label: string, v: string, f: (s: string) => void, ph: number) => (
    <label className="min-w-0 flex-1 text-[.95rem] text-navy-soft">{label}<span className="relative mt-1 block"><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink">₹</span>
      <input className="field tnum !pl-7 !pr-2 text-ink" inputMode="numeric" value={v} placeholder={ph.toLocaleString('en-IN')} onChange={(e) => f(e.target.value.replace(/\D/g, '').slice(0, 8))} onBlur={apply} onKeyDown={(e) => e.key === 'Enter' && apply()} /></span></label>
  );
  return <div className="flex gap-3">{inp(t('min'), lo, setLo, min)}{inp(t('max'), hi, setHi, max)}</div>;
}

export function FilterPanel({ facets }: { facets: Facets }) {
  const { t } = useLang(); const q = useSearchParams(); const { set } = useContext(Busy);
  return (
    <div className="divide-y divide-line">
      <label className="flex min-h-[56px] cursor-pointer items-center justify-between gap-3 pb-3 font-bold text-navy">{t('inStockOnly')}
        <input type="checkbox" role="switch" className="peer sr-only" checked={q.get('available') === 'true'} onChange={(e) => set({ available: e.target.checked ? 'true' : null })} />
        <span aria-hidden="true" className="relative h-7 w-12 shrink-0 rounded-full bg-[#8587ab] transition-colors after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-leaf peer-checked:after:translate-x-5 peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-navy" />
      </label>
      <fieldset className="py-5"><legend className="float-left mb-3 w-full font-bold text-navy">{t('price')}</legend><div className="clear-both"><PriceRange min={facets.price.min} max={facets.price.max} /></div></fieldset>
      {GROUPS.map(([param, label, key], gi) => {
        const items = facets[key], picked = split(q.get(param));
        if (!items.length) return null;
        return (
          <Fold key={param} title={t(label)} open={gi < 2 || picked.length > 0}>
            <ul className="pb-3">{items.map((o) => {
              const has = picked.includes(o.value);
              return <li key={o.value}><label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-[8px] hover:text-saffron-deep">
                <input type="checkbox" checked={has} onChange={() => set({ [param]: (has ? picked.filter((x) => x !== o.value) : [...picked, o.value]).join(',') || null })} className="tick" />
                <span className="flex-1 leading-snug">{name(t, param, o)}</span><span className="tnum text-[.95rem] text-navy-soft">{o.count}</span></label></li>;
            })}</ul>
          </Fold>
        );
      })}
    </div>
  );
}

export function SortSelect({ bare }: { bare?: boolean }) {
  const { t } = useLang(); const q = useSearchParams(); const { set } = useContext(Busy);
  return (
    <label className={bare ? 'relative flex min-h-[56px] flex-1 items-center justify-center gap-2 font-bold text-navy' : 'flex items-center gap-3 font-semibold text-navy'}>
      {bare && <ArrowUpDown size={19} aria-hidden="true" />}<span>{t('sort')}</span>
      <select value={q.get('sort') || 'newest'} onChange={(e) => set({ sort: e.target.value === 'newest' ? null : e.target.value })} className={bare ? 'absolute inset-0 opacity-0' : 'field !w-auto'}>
        <option value="newest">{t('newest')}</option><option value="price_asc">{t('priceLow')}</option><option value="price_desc">{t('priceHigh')}</option>
      </select>
    </label>
  );
}

export function MobileFilterBar({ facets, total }: { facets: Facets; total: number }) {
  const { t } = useLang(); const q = useSearchParams(); const [open, setOpen] = useState(false);
  const n = ['category', 'craft', 'state', 'weaver', 'designer'].reduce((k, p) => k + split(q.get(p)).length, 0) + (q.get('available') ? 1 : 0) + (q.get('minPrice') || q.get('maxPrice') ? 1 : 0);
  return (
    <>
      <div className="sticky top-[var(--head)] z-30 -mx-4 mb-5 flex divide-x divide-line border-y border-line bg-white sm:-mx-6 lg:hidden">
        <button type="button" onClick={() => setOpen(true)} className="flex min-h-[56px] flex-1 items-center justify-center gap-2 font-bold text-navy"><SlidersHorizontal size={19} />{t('filter')}{n > 0 && <span className="tnum grid h-6 min-w-[24px] place-items-center rounded-full bg-saffron px-1.5 text-[.9rem] text-ink">{n}</span>}</button>
        <SortSelect bare />
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} side="bottom" label={t('filters')}>
        <div className="sticky top-0 z-10 flex items-center justify-between bg-white px-5 pb-1 pt-4"><h2 className="font-display text-[1.6rem] text-navy">{t('filters')}</h2><button type="button" aria-label={t('close')} onClick={() => setOpen(false)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-navy-tint"><X size={22} /></button></div>
        <div className="px-5 pb-6"><FilterPanel facets={facets} /></div>
        <div className="sticky bottom-0 bg-white p-4 shadow-bar"><button type="button" onClick={() => setOpen(false)} className="btn-navy w-full">{t('show')} {total} {t(total === 1 ? 'piece' : 'pieces')}</button></div>
      </Sheet>
    </>
  );
}

export function ActiveChips({ facets }: { facets: Facets }) {
  const { t } = useLang(); const q = useSearchParams(); const { set } = useContext(Busy);
  const chips: [string, () => void][] = [];
  const term = q.get('query'); if (term) chips.push([`“${term}”`, () => set({ query: null })]);
  for (const [param, , key] of GROUPS) { const v = split(q.get(param)); v.forEach((x) => chips.push([name(t, param, facets[key].find((o) => o.value === x) || { value: x, label: x }), () => set({ [param]: v.filter((y) => y !== x).join(',') || null })])); }
  const lo = q.get('minPrice'), hi = q.get('maxPrice');
  if (lo || hi) chips.push([`${formatPrice(lo || facets.price.min)} – ${formatPrice(hi || facets.price.max)}`, () => set({ minPrice: null, maxPrice: null })]);
  if (q.get('available') === 'true') chips.push([t('inStock'), () => set({ available: null })]);
  if (!chips.length) return null;
  return (
    <div className="mb-6 flex flex-wrap items-center gap-2">
      {chips.map(([label, off]) => <button key={label} type="button" onClick={off} aria-label={`${t('remove')}: ${label}`} className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-saffron-tint py-1 pl-4 pr-3 font-semibold text-navy hover:bg-saffron-light">{label}<X size={17} strokeWidth={2.4} /></button>)}
      <button type="button" onClick={() => set({ query: null, category: null, craft: null, state: null, weaver: null, designer: null, minPrice: null, maxPrice: null, available: null })} className="link min-h-[44px] px-2">{t('clearAll')}</button>
    </div>
  );
}
