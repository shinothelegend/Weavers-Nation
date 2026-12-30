import Link from 'next/link';
import { ArrowRight, BadgeCheck, CircleCheck, Plus, Shirt, Sparkles, Users } from 'lucide-react';
import { listAll, metrics, type AdminRow, type Entity } from '@/server/admin';
import { Status } from '@/components/admin/Status';
import { Photo } from '@/components/ui/Photo';
import { ago } from '@/lib/ago';

const ONE: Record<Entity, string> = { products: 'Product', weavers: 'Weaver', designers: 'Designer', categories: 'Category' };
type Row = AdminRow & { e: Entity };
const n = (rows: AdminRow[], s: string) => rows.filter((r) => r.status === s).length;
const split = (rows: AdminRow[]) => [`${n(rows, 'PUBLISHED')} live`, n(rows, 'DRAFT') && `${n(rows, 'DRAFT')} draft`, n(rows, 'ARCHIVED') && `${n(rows, 'ARCHIVED')} archived`].filter(Boolean).join(', ');

export default async function Dashboard() {
  const [m, products, weavers, designers, categories] = await Promise.all([metrics(), listAll('products'), listAll('weavers'), listAll('designers'), listAll('categories')]);
  const of = (rows: AdminRow[], e: Entity): Row[] => rows.map((r) => ({ ...r, e }));
  const everyone = [...of(products, 'products'), ...of(weavers, 'weavers'), ...of(designers, 'designers')];

  const tiles = [
    ['Products', m.totalProducts, split(products), '/admin/products', Shirt, 'bg-tile-sand', '/art/cloth/sarees.webp'],
    ['Published products', m.publishedProducts, `of ${m.totalProducts} on the shop`, '/admin/products?status=PUBLISHED', BadgeCheck, 'bg-tile-leaf', '/art/bag.webp'],
    ['Weavers', m.totalWeavers, split(weavers), '/admin/weavers', Users, 'bg-tile-sky', '/art/charkha.webp'],
    ['Designers', m.totalDesigners, split(designers), '/admin/designers', Sparkles, 'bg-tile-clay', '/art/spools.webp'],
  ] as const;

  const todo = [
    ...everyone.filter((r) => r.status === 'DRAFT').map((r) => ({ ...r, why: 'Draft' })),
    ...of(products, 'products').filter((r) => r.status === 'PUBLISHED' && r.available === false).map((r) => ({ ...r, why: 'Cannot be bought' })),
    ...of(categories, 'categories').filter((r) => r.status === 'ACTIVE' && !r.count).map((r) => ({ ...r, why: 'No products yet' })),
  ];
  const recent = [...everyone].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 7);
  const bars = [...categories].sort((a, b) => (b.count || 0) - (a.count || 0));
  const most = Math.max(1, ...bars.map((c) => c.count || 0));
  const card = 'overflow-hidden rounded-[24px] border border-line bg-card';

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-[2.3rem] leading-tight text-navy">Dashboard</h1>
        <div className="flex w-full gap-2 sm:w-auto sm:gap-2.5">
          {(['designers', 'weavers'] as const).map((e) => <Link key={e} href={`/admin/${e}/new`} className="btn-line flex-1 !gap-1 !px-2 sm:!gap-2 sm:!px-5"><Plus size={18} strokeWidth={2.6} />{ONE[e]}</Link>)}
          <Link href="/admin/products/new" className="btn-saffron flex-1 !gap-1 !px-2 sm:!gap-2 sm:!px-6"><Plus size={18} strokeWidth={2.6} />Product</Link>
        </div>
      </div>

      <dl className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {tiles.map(([label, value, note, href, Icon, tint, art]) => (
          <div key={label} className={`group relative flex min-h-[190px] flex-col overflow-hidden rounded-[24px] p-4 transition-shadow hover:shadow-lift sm:min-h-[212px] sm:p-6 ${tint}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={art} alt="" width={400} height={400} className="pointer-events-none absolute right-1.5 bottom-1.5 hidden h-[62%] w-[54%] object-contain object-right transition-transform duration-500 ease-out group-hover:-translate-y-1.5 min-[480px]:block" />
            <dt className="flex items-start justify-between gap-2 font-bold leading-snug text-navy"><Link href={href} className="after:absolute after:inset-0 after:z-10 after:rounded-[24px]">{label}</Link><Icon size={22} strokeWidth={2.2} className="shrink-0" aria-hidden="true" /></dt>
            <dd data-testid={`metric-${label}`} className="relative mt-auto pt-5 font-display text-[2.9rem] leading-none text-navy sm:text-[3.4rem]">{value}</dd>
            <dd className="relative mt-2 max-w-[62%] text-[.95rem] font-medium leading-snug text-navy max-[479px]:max-w-none">{note}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4 grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section className={`${card} order-2 xl:order-1`} aria-labelledby="recent">
          <h2 id="recent" className="px-4 pb-3 pt-5 text-[1.25rem] font-bold text-navy sm:px-6">Recently edited</h2>
          <ul className="divide-y divide-line border-t border-line">
            {recent.map((r) => (
              <li key={r.id}><Link href={`/admin/${r.e}/${r.id}`} className="grid min-h-[76px] grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-4 px-4 py-2.5 hover:bg-saffron-tint sm:grid-cols-[48px_minmax(0,1fr)_104px_104px] sm:px-6">
                <Photo src={r.image} alt="" sizes="48px" className="h-14 w-12 rounded-[10px]" />
                <span className="min-w-0"><span className="line-clamp-2 font-semibold leading-snug text-navy">{r.name}</span><span className="block truncate text-[.95rem]">{ONE[r.e]}{r.detail && `, ${r.detail}`}</span></span>
                <time dateTime={r.updatedAt} className="hidden text-[.95rem] sm:block">{ago(r.updatedAt)}</time>
                <span className="text-right"><Status s={r.status} /></span>
              </Link></li>
            ))}
          </ul>
        </section>

        <div className="order-1 grid grid-cols-1 gap-4 xl:order-2">
          <section className={card} aria-labelledby="todo">
            <h2 id="todo" className="flex items-baseline justify-between px-4 pb-3 pt-5 text-[1.25rem] font-bold text-navy sm:px-6">Needs attention{todo.length > 0 && <span className="tnum">{todo.length}</span>}</h2>
            {todo.length === 0 ? <p className="flex items-center gap-2.5 border-t border-line px-4 py-5 font-semibold text-leaf-deep sm:px-6"><CircleCheck size={22} />All clear</p> : (
              <ul className="divide-y divide-line border-t border-line">
                {todo.slice(0, 5).map((r) => <li key={r.e + r.id + r.why}><Link href={`/admin/${r.e}/${r.id}`} className="group flex min-h-[64px] items-center gap-3 px-4 py-2 hover:bg-saffron-tint sm:px-6"><span className="min-w-0 flex-1"><span className="block truncate font-semibold text-navy">{r.name}</span><span className="block text-[.95rem]">{ONE[r.e]}: {r.why.toLowerCase()}</span></span><ArrowRight size={19} className="shrink-0 text-navy transition-transform group-hover:translate-x-1" /></Link></li>)}
              </ul>
            )}
          </section>

          <section className={card} aria-labelledby="bycat">
            <h2 id="bycat" className="px-4 pt-5 text-[1.25rem] font-bold text-navy sm:px-6">Products by category</h2>
            <ul className="px-2 pb-3 pt-2 sm:px-4">
              {bars.map((c) => (
                <li key={c.id}><Link href={`/admin/products?q=${encodeURIComponent(c.name)}`} className="block rounded-[10px] px-2 py-2 hover:bg-saffron-tint">
                  <span className="flex justify-between gap-3 text-[.98rem] font-semibold"><span className="truncate">{c.name}</span><span className="tnum">{c.count || 0}</span></span>
                  <span aria-hidden="true" className="mt-1.5 block h-2 rounded-r-[4px] bg-bar forced-colors:bg-[CanvasText]" style={{ width: `${((c.count || 0) / most) * 100}%` }} />
                </Link></li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}
