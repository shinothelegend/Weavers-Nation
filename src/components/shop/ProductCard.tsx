import Link from 'next/link';
import type { ProductCardView } from '@/server/catalog';
import { formatPrice } from '@/domain/money';
import type { T } from '@/i18n/dict';
import { Photo } from '@/components/ui/Photo';

export function ProductCard({ p, t, eager, sizes = '(min-width:1280px) 300px, (min-width:640px) 33vw, 50vw' }: { p: ProductCardView; t: T; eager?: boolean; sizes?: string }) {
  return (
    <article data-testid="product-card" className="group relative">
      <Link href={`/products/${p.slug}`} data-morph className="block">
        <div className="relative">
          <div data-piece className={`overflow-hidden rounded-card ${p.availability ? '' : 'opacity-60'}`}>
            <Photo imgClass="transition-transform duration-700 ease-out group-hover:scale-[1.04]" src={p.image} alt={p.imageAlt} sizes={sizes} eager={eager} className="aspect-[4/5] rounded-card" />
          </div>
          {!p.availability && <span className="absolute left-2.5 top-2.5 rounded-full bg-white px-3 py-1 text-[.9rem] font-bold text-sindoor">{t('soldOut')}</span>}
        </div>
        <p className="mt-3 text-[.95rem] text-navy-soft">{[p.category && t.cat(p.category), p.weaver?.location?.split(',')[0]].filter(Boolean).join(' · ')}</p>
        <h3 className="mt-0.5 line-clamp-2 font-semibold leading-snug text-navy sm:text-[1.12rem]">{p.name}</h3>
        <p className="tnum mt-1 text-[1.12rem] font-bold">{formatPrice(p.price, p.currencyCode)}</p>
      </Link>
      {(p.weaver || p.designer) && <p className="text-[.95rem] text-navy-soft">
        {p.weaver && <Link href={`/weavers/${p.weaver.slug}`} className="inline-block py-1 underline-offset-4 hover:text-navy hover:underline">{p.weaver.name}</Link>}
        {p.weaver && p.designer && ' × '}
        {p.designer && <Link href={`/designers/${p.designer.slug}`} className="inline-block py-1 underline-offset-4 hover:text-navy hover:underline">{p.designer.name}</Link>}
      </p>}
    </article>
  );
}
