import type { Metadata } from 'next';
import Link from 'next/link';
import { listCategories, listProducts, productFacets } from '@/server/catalog';
import { getT } from '@/i18n/server';
import { toQuery, withParams, type Params } from '@/lib/query';
import { ActiveChips, FilterPanel, FilterProvider, MobileFilterBar, Results, SortSelect } from '@/components/shop/Filters';
import { Nothing } from '@/components/shop/Nothing';
import { Pager } from '@/components/shop/Pager';
import { ProductCard } from '@/components/shop/ProductCard';
import { Reveal } from '@/components/ui/Reveal';

import { ART } from '@/lib/art';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Shop handloom', description: 'Sarees, dupattas, shawls and fabric from India’s handloom towns.' };

export default async function Products({ searchParams }: { searchParams: Params }) {
  const t = getT();
  const q = toQuery(searchParams);
  const ask = new URLSearchParams(q); ask.set('pageSize', '12');
  const [list, facets, cats] = await Promise.all([listProducts(ask), productFacets(), listCategories()]);
  const picked = (q.get('category') || '').split(',').filter(Boolean);
  const only = picked.length === 1 ? cats.find((c) => c.slug === picked[0]) : null;
  return (
    <div className="wrap pt-8 sm:pt-10">
      <h1 className="h-page">{only ? t.cat(only) : t('allPieces')}</h1>
      <nav aria-label={t('category')} className="scroll-x -mx-4 mt-7 gap-3 px-4 py-4 scroll-px-4 sm:mx-0 sm:px-0 lg:grid lg:grid-cols-7">
        {[{ slug: '', name: t('allPieces'), count: 1, id: 'all' }, ...cats].filter((c) => c.count > 0).map((c) => {
          const on = c.slug ? picked.includes(c.slug) : !picked.length;
          return (
            <Link key={c.id} scroll={false} href={withParams('/products', q, { category: c.slug || null })} aria-current={on ? 'true' : undefined} className={`group flex min-h-[72px] shrink-0 snap-start items-center gap-2 rounded-full pr-6 font-bold leading-tight transition-colors duration-300 lg:h-[148px] lg:flex-col lg:justify-end lg:gap-1 lg:rounded-[26px] lg:px-2 lg:pb-4 lg:text-center ${c.slug ? 'pl-3' : 'pl-6'} ${on ? 'bg-pick text-pick-ink' : 'bg-navy-tint text-navy hover:bg-saffron-light'}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ART.has(c.slug) ? `/art/cloth/${c.slug}.webp` : '/art/bag.webp'} alt="" width={800} height={600} className={`-my-3 h-[70px] w-[84px] object-contain transition-transform duration-300 ease-out group-hover:-translate-y-1 lg:my-0 lg:h-[88px] lg:w-[84%] `} />
              {t.cat(c)}
            </Link>
          );
        })}
      </nav>
      <FilterProvider>
        <MobileFilterBar facets={facets} total={list.total} />
        <div className="mt-2 lg:mt-8 lg:grid lg:grid-cols-[264px_1fr] lg:gap-12">
          <aside aria-label={t('filters')} className="hidden lg:block"><FilterPanel facets={facets} /></aside>
          <div>
            <div className="mb-5 flex items-center justify-between gap-4">
              <p aria-live="polite" data-testid="result-count" className="tnum text-[1.05rem] font-semibold">{list.total} {t(list.total === 1 ? 'piece' : 'pieces')}</p>
              <div className="hidden lg:block"><SortSelect /></div>
            </div>
            <ActiveChips facets={facets} />
            <Results>
              {list.items.length === 0 ? <Nothing title={t('nothing')} href="/products" label={t('allPieces')} /> : (
                <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3">{list.items.map((p, i) => <Reveal key={p.id} i={i % 3} now={i < 3}><ProductCard p={p} t={t} eager={i < 3} /></Reveal>)}</div>
              )}
              <Pager base="/products" query={q} page={list.page} pageSize={list.pageSize} total={list.total} t={t} />
            </Results>
          </div>
        </div>
      </FilterProvider>
    </div>
  );
}
