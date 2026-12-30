'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Search as Icon, X } from 'lucide-react';
import type { Paged, ProductCardView, WeaverCardView } from '@/server/catalog';
import { formatPrice } from '@/domain/money';
import { useLang } from '@/i18n/client';
import { Photo } from '@/components/ui/Photo';
import { Sheet } from '@/components/ui/Sheet';

const POPULAR = ['Kanjeevaram', 'Ikat', 'Banarasi', 'Pashmina', 'Jamdani', 'Gadwal'];
type Found = { products: ProductCardView[]; total: number; weavers: WeaverCardView[] };

export function SearchSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useLang();
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState('');
  const [found, setFound] = useState<Found | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'error'>('idle');

  useEffect(() => { if (open) requestAnimationFrame(() => input.current?.focus()); }, [open]);
  useEffect(() => {
    const term = q.trim();
    if (!term) { setFound(null); setState('idle'); return; }
    const ac = new AbortController();
    setState('busy');
    const id = setTimeout(async () => {
      try {
        const get = async (u: string) => { const r = await fetch(u, { signal: ac.signal }); if (!r.ok) throw new Error(String(r.status)); return r.json(); };
        const [p, w]: [Paged<ProductCardView>, Paged<WeaverCardView>] = await Promise.all([get(`/api/v1/products?pageSize=6&query=${encodeURIComponent(term)}`), get(`/api/v1/weavers?pageSize=3&query=${encodeURIComponent(term)}`)]);
        setFound({ products: p.items, total: p.total, weavers: w.items }); setState('idle');
      } catch { if (!ac.signal.aborted) setState('error'); }
    }, 220);
    return () => { clearTimeout(id); ac.abort(); };
  }, [q]);

  const go = (term: string) => { onClose(); router.push(term.trim() ? `/products?query=${encodeURIComponent(term.trim())}` : '/products'); };
  return (
    <Sheet open={open} onClose={onClose} side="top" label={t('search')}>
      <div className="wrap pb-8 pt-4">
        <form role="search" onSubmit={(e) => { e.preventDefault(); go(q); }} className="flex items-center gap-3 border-b-2 border-navy">
          <Icon className="shrink-0 text-navy" size={24} />
          <input ref={input} type="search" value={q} maxLength={100} onChange={(e) => setQ(e.target.value)} aria-label={t('search')} placeholder={t('searchHint')} className="min-h-[60px] w-full min-w-0 bg-transparent text-[1.25rem] outline-none placeholder:text-navy-soft sm:text-[1.6rem] [&::-webkit-search-cancel-button]:hidden" />
          <button type="button" onClick={onClose} aria-label={t('close')} className="grid h-11 w-11 shrink-0 place-items-center rounded-full hover:bg-navy-tint"><X size={22} /></button>
        </form>
        <div className="h-[3px]">{state === 'busy' && <div className="thread-bar" />}</div>
        <div aria-live="polite" className="pt-5">
          {state === 'error' && <p className="font-semibold text-sindoor">{t('offline')}</p>}
          {!q.trim() && (
            <><h3 className="mb-3 font-semibold text-navy-soft">{t('popular')}</h3>
              <div className="flex flex-wrap gap-2.5">{POPULAR.map((p) => <button key={p} type="button" onClick={() => go(p)} className="min-h-[46px] rounded-full bg-saffron-tint px-5 font-semibold text-navy hover:bg-saffron-light">{p}</button>)}</div></>
          )}
          {found && q.trim() && state !== 'error' && (
            found.products.length + found.weavers.length === 0 ? <p className="py-6 font-display text-[1.6rem] text-navy">{t('nothing')}</p> : (
              <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
                <div>
                  <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                    {found.products.map((p) => (
                      <li key={p.id}><Link href={`/products/${p.slug}`} onClick={onClose} className="flex items-center gap-4 rounded-[12px] p-1.5 hover:bg-saffron-tint">
                        <Photo src={p.image} alt="" sizes="72px" className="h-[84px] w-[68px] shrink-0 rounded-[8px]" />
                        <span className="min-w-0"><span className="block font-semibold leading-snug text-navy">{p.name}</span><span className="tnum text-[.95rem]">{formatPrice(p.price)}</span></span>
                      </Link></li>
                    ))}
                  </ul>
                  {found.total > found.products.length && <button type="button" onClick={() => go(q)} className="link mt-4 min-h-[44px]">{t('seeAll')} ({found.total})</button>}
                </div>
                {found.weavers.length > 0 && <ul className="space-y-2">{found.weavers.map((w) => (
                  <li key={w.id}><Link href={`/weavers/${w.slug}`} onClick={onClose} className="flex items-center gap-3 rounded-[12px] p-1.5 hover:bg-leaf-tint"><Photo src={w.image} alt="" sizes="60px" className="h-14 w-14 shrink-0 rounded-full" /><span><span className="block font-semibold text-navy">{w.name}</span><span className="text-[.95rem]">{w.location}</span></span></Link></li>
                ))}</ul>}
              </div>
            )
          )}
        </div>
      </div>
    </Sheet>
  );
}
