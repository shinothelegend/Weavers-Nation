import type { Metadata } from 'next';
import Link from 'next/link';
import { listWeavers, peopleFacets } from '@/server/catalog';
import { getT } from '@/i18n/server';
import { toQuery, type Params } from '@/lib/query';
import { town } from '@/lib/towns';
import { Nothing } from '@/components/shop/Nothing';
import { Pager } from '@/components/shop/Pager';
import { PeopleFilters } from '@/components/shop/PeopleFilters';
import { Photo } from '@/components/ui/Photo';
import { Reveal } from '@/components/ui/Reveal';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Weavers', description: 'Meet the handloom weavers behind every piece, town by town.' };

export default async function Weavers({ searchParams }: { searchParams: Params }) {
  const t = getT(), q = toQuery(searchParams);
  const [list, f] = await Promise.all([listWeavers(q), peopleFacets()]);
  return (
    <div className="wrap pt-8 sm:pt-12">
      <h1 className="h-page">{t('handsBehind')}</h1>
      <PeopleFilters base="/weavers" selects={[{ param: 'location', label: t('state'), all: t('allStates'), options: f.states }, { param: 'craft', label: t('craft'), all: t('allCrafts'), options: f.crafts }]} />
      {list.items.length === 0 ? <Nothing title={t('nothing')} href="/weavers" label={t('seeAll')} /> : (
        <ul className="mt-6 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {list.items.map((w, i) => {
            const p = town(w.location);
            return <li key={w.id} data-testid="weaver-card"><Reveal i={i % 3} now={i < 3}><Link href={`/weavers/${w.slug}`} className="group block">
              <Photo src={w.image} alt={w.name} eager={i < 3} sizes="(min-width:1024px) 400px, (min-width:640px) 50vw, 100vw" className="jharokha aspect-[4/5]" imgClass="transition-transform duration-700 ease-out group-hover:scale-105" />
              <div className="mt-4 flex items-start justify-between gap-4"><div><h2 className="text-[1.4rem] font-bold leading-tight text-navy group-hover:underline group-hover:decoration-saffron group-hover:underline-offset-4">{w.name}</h2><p className="mt-1">{w.location}</p><p className="font-semibold text-saffron-deep">{w.primaryCraft}</p></div>
                {p.native && <span lang={p.lang} dir="auto" className="shrink-0 pt-0.5 text-[1.15rem] font-bold text-navy">{p.native}</span>}</div>
            </Link></Reveal></li>;
          })}
        </ul>
      )}
      <Pager base="/weavers" query={q} page={list.page} pageSize={list.pageSize} total={list.total} t={t} />
    </div>
  );
}
