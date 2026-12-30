import type { Metadata } from 'next';
import Link from 'next/link';
import { listDesigners, peopleFacets } from '@/server/catalog';
import { getT } from '@/i18n/server';
import { toQuery, type Params } from '@/lib/query';
import { Nothing } from '@/components/shop/Nothing';
import { Pager } from '@/components/shop/Pager';
import { PeopleFilters } from '@/components/shop/PeopleFilters';
import { Photo } from '@/components/ui/Photo';
import { Reveal } from '@/components/ui/Reveal';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Designers', description: 'Designers who work with India’s handloom weavers.' };

export default async function Designers({ searchParams }: { searchParams: Params }) {
  const t = getT(), q = toQuery(searchParams);
  const [list, f] = await Promise.all([listDesigners(q), peopleFacets()]);
  return (
    <div className="wrap pt-8 sm:pt-12">
      <h1 className="h-page">{t('designersTitle')}</h1>
      <PeopleFilters base="/designers" selects={[{ param: 'specialization', label: t('specialization'), all: t('allSpecs'), options: f.specializations }, { param: 'location', label: t('city'), all: t('allPlaces'), options: f.cities }]} />
      {list.items.length === 0 ? <Nothing title={t('nothing')} href="/designers" label={t('seeAll')} /> : (
        <ul className="mt-6 space-y-6">
          {list.items.map((d, i) => (
            <li key={d.id} data-testid="designer-card"><Reveal now={i < 2}><Link href={`/designers/${d.slug}`} className={`group grid overflow-hidden rounded-card sm:grid-cols-[1fr_1.25fr] ${['bg-saffron-tint', 'bg-leaf-tint', 'bg-navy-tint'][i % 3]}`}>
              <Photo src={d.image} alt={d.name} eager={i < 2} sizes="(min-width:640px) 560px, 100vw" className="aspect-[5/4] sm:aspect-auto sm:h-[380px]" imgClass="object-[50%_25%] transition-transform duration-700 ease-out group-hover:scale-105" />
              <div className="flex flex-col justify-center p-6 sm:p-12"><h2 className="font-display text-[2rem] leading-tight text-navy sm:text-[3rem]">{d.name}</h2><p className="mt-2 text-[1.1rem] font-semibold text-navy">{d.specialization}, {d.location}</p><p className="mt-4 max-w-[44ch] text-[1.12rem]">{d.shortDescription}</p></div>
            </Link></Reveal></li>
          ))}
        </ul>
      )}
      <Pager base="/designers" query={q} page={list.page} pageSize={list.pageSize} total={list.total} t={t} />
    </div>
  );
}
