'use client';
import Link from 'next/link';
import { useState } from 'react';
import { Plus, Search } from 'lucide-react';
import type { AdminRow, Entity } from '@/server/admin';
import { formatPrice } from '@/domain/money';
import { Photo } from '@/components/ui/Photo';
import { ago } from '@/lib/ago';
import { Status } from './Status';

export const ONE: Record<Entity, string> = { weavers: 'weaver', designers: 'designer', products: 'product', categories: 'category' };

export function AdminList({ entity, rows, initial, find = '' }: { entity: Entity; rows: AdminRow[]; initial?: string; find?: string }) {
  const states = entity === 'categories' ? ['ACTIVE', 'INACTIVE'] : ['PUBLISHED', 'DRAFT', 'ARCHIVED'];
  const [status, setStatus] = useState(initial && states.includes(initial) ? initial : '');
  const [q, setQ] = useState(typeof find === 'string' ? find : '');
  const hit = rows.filter((r) => `${r.name} ${r.detail}`.toLowerCase().includes(q.trim().toLowerCase()));
  const show = hit.filter((r) => !status || r.status === status);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="font-display text-[2.3rem] capitalize leading-tight text-navy">{entity}</h1><Link href={`/admin/${entity}/new`} className="btn-saffron"><Plus size={19} strokeWidth={2.6} />Add {ONE[entity]}</Link></div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <label className="relative min-w-[240px] flex-1 sm:max-w-[340px]"><span className="sr-only">Search {entity}</span><Search size={19} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-navy" /><input type="search" className="field !pl-11" placeholder={`Search ${entity}`} value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <div role="group" aria-label="Status" className="scroll-x gap-1.5">{['', ...states].map((s) => <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)} className={`min-h-[44px] shrink-0 rounded-full px-4 font-semibold ${status === s ? 'bg-pick text-pick-ink' : 'text-navy hover:bg-navy-tint'}`}>{s ? s[0] + s.slice(1).toLowerCase() : 'All'} <span className="tnum font-normal">{hit.filter((r) => !s || r.status === s).length}</span></button>)}</div>
      </div>
      {show.length === 0 ? <p className="mt-10 text-[1.1rem]">{rows.length ? 'Nothing matches.' : `No ${entity} yet.`}</p> : (
        <ul className="mt-5 divide-y divide-line overflow-hidden rounded-[20px] border border-line bg-card">
          {show.map((r) => (
            <li key={r.id} data-testid="admin-row"><Link href={`/admin/${entity}/${r.id}`} className="grid min-h-[84px] grid-cols-[56px_1fr_auto] items-center gap-4 px-3 py-2.5 hover:bg-saffron-tint sm:px-5 md:grid-cols-[56px_1fr_120px_110px_110px]">
              <Photo src={r.image} alt="" sizes="56px" className="h-[68px] w-14 rounded-[10px]" />
              <span className="min-w-0"><span className="line-clamp-2 font-semibold leading-snug text-navy">{r.name}{r.featured && <span className="ml-2 text-[.92rem] font-bold text-saffron-deep">Featured</span>}</span><span className="block truncate text-[.95rem]">{r.detail}</span></span>
              <span className="tnum hidden text-right font-semibold md:block">{entity === 'products' ? formatPrice(r.price) : entity === 'categories' ? `${r.count} products` : ''}</span>
              <time dateTime={r.updatedAt} suppressHydrationWarning className="hidden text-right text-[.95rem] md:block">{ago(r.updatedAt)}</time>
              <span className="text-right"><Status s={r.status} /></span>
            </Link></li>
          ))}
        </ul>
      )}
    </>
  );
}
