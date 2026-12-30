import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { homeContent } from '@/server/catalog';
import { getT } from '@/i18n/server';
import { LoomHero } from '@/components/loom/LoomHero';
import { ProductCard } from '@/components/shop/ProductCard';
import { Towns } from '@/components/shop/Towns';
import { ART } from '@/lib/art';
import { Photo } from '@/components/ui/Photo';
import { Reveal } from '@/components/ui/Reveal';

export const dynamic = 'force-dynamic';

const TILES = [
  ['bg-tile-sand text-navy', 'lg:col-span-5'], ['bg-navy text-white', 'lg:col-span-4'], ['bg-tile-leaf text-navy', 'lg:col-span-3'],
  ['bg-tile-sky text-navy', 'lg:col-span-3'], ['bg-saffron text-ink', 'lg:col-span-5'], ['bg-tile-clay text-navy', 'lg:col-span-4'],
] as const;

export default async function Home() {
  const t = getT();
  const { products, weavers, designers, categories } = await homeContent();
  const all = (href: string, light = false) => <Link href={href} className={`inline-flex min-h-[44px] items-center gap-2 font-bold ${light ? 'text-saffron-light' : 'text-navy'} underline-offset-4 hover:underline`}>{t('seeAll')}<ArrowRight size={19} strokeWidth={2.5} /></Link>;
  return (
    <>
      <LoomHero />

      {categories.length > 0 && (
        <section aria-label={t('category')} className="wrap pt-12 sm:pt-16">
          <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-12">
            {categories.map((c, i) => {
              const [tile, span] = TILES[i % TILES.length];
              return (
                <li key={c.id} className={span}><Reveal i={i % 3}>
                  <Link href={`/products?category=${c.slug}`} className={`group relative block h-[250px] overflow-hidden rounded-[28px] sm:h-[340px] lg:h-[400px] lg:rounded-[36px] ${tile}`}>
                    <span className="absolute left-5 top-4 z-10 max-w-[80%] font-display text-[1.45rem] leading-[1.05] sm:left-8 sm:top-7 sm:text-[2.3rem]">{t.cat(c)}</span>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {ART.has(c.slug) ? <span className="absolute inset-x-[7%] bottom-[7%] top-[25%] transition-transform duration-500 ease-out group-hover:-translate-y-1.5"><img src={`/art/cloth/${c.slug}.webp`} alt="" width={800} height={800} className="h-full w-full object-contain" /></span>
                      : <Photo src={c.image} alt="" sizes="(min-width:1024px) 480px, 50vw" className="!absolute inset-0 h-full w-full" />}
                  </Link>
                </Reveal></li>
              );
            })}
          </ul>
        </section>
      )}

      {products.length > 0 && (
        <section className="wrap pt-20 sm:pt-28">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-2"><h2 className="h-sec">{t('newPieces')}</h2>{all('/products')}</div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-4">{products.map((p, i) => <Reveal key={p.id} i={i % 4}><ProductCard p={p} t={t} /></Reveal>)}</div>
        </section>
      )}

      {weavers.length > 0 && (
        <section className="on-dark mt-24 sm:mt-32">
          <div className="border-temple-navy" aria-hidden="true" />
          <div className="bg-navy py-16 text-white sm:py-28"><div className="wrap">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-2"><h2 className="h-sec !text-white">{t('loomTowns')}</h2>{all('/weavers', true)}</div>
            <Towns weavers={weavers} />
          </div></div>
        </section>
      )}

      {designers.length > 0 && (
        <section className="wrap pt-20 sm:pt-28">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-2"><h2 className="h-sec">{t('designersTitle')}</h2>{all('/designers')}</div>
          <div className="grid gap-x-6 gap-y-10 md:grid-cols-3">
            {designers.map((d, i) => (
              <Reveal key={d.id} i={i}><Link href={`/designers/${d.slug}`} className="group block">
                <Photo src={d.image} alt={d.name} sizes="(min-width:768px) 33vw, 100vw" className="aspect-[5/4] rounded-card" imgClass="object-[50%_25%] transition-transform duration-700 ease-out group-hover:scale-105" />
                <h3 className="mt-4 text-[1.35rem] font-bold text-navy">{d.name}</h3><p className="text-[1.02rem]">{d.specialization}, {d.location?.split(',')[0]}</p>
              </Link></Reveal>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
