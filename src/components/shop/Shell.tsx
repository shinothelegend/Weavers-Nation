import Link from 'next/link';
import { getT } from '@/i18n/server';
import { listCategories } from '@/server/catalog';
import { ART } from '@/lib/art';
import { LogoMark } from '@/components/ui/Logo';
import { Transitions } from '@/components/ui/Transitions';
import { CartProvider } from './Cart';
import { Nav } from './Nav';

export async function Shell({ children }: { children: React.ReactNode }) {
  const t = getT();
  const cats = (await listCategories()).filter((c) => c.count > 0);
  return (
    <CartProvider cats={cats.filter((c) => ART.has(c.slug)).slice(0, 3).map((c) => ({ slug: c.slug, name: t.cat(c) }))}>
      <a href="#main" className="btn-navy fixed left-4 top-3 z-50 -translate-y-24 focus:translate-y-0">{t('skip')}</a>
      <Nav />
      <main id="main" tabIndex={-1} className="min-h-[60vh] outline-none">{children}</main>
      <Footer cats={cats} />
      <Transitions />
    </CartProvider>
  );
}

function Footer({ cats }: { cats: Awaited<ReturnType<typeof listCategories>> }) {
  const t = getT();
  const a = 'inline-flex min-h-[44px] items-center text-[1.05rem] text-white hover:text-saffron-light';
  return (
    <footer className="on-dark relative z-10 -mt-1 bg-page pt-24">
      <div className="border-temple-navy" aria-hidden="true" />
      <div className="overflow-hidden bg-navy pb-[84px] text-white lg:pb-0">
        <div className="wrap grid gap-10 pb-10 pt-12 sm:grid-cols-[1.3fr_1fr_1fr]">
          <LogoMark size={92} />
          <nav aria-label={t('shop')}><ul>{cats.map((c) => <li key={c.id}><Link href={`/products?category=${c.slug}`} className={a}>{t.cat(c)}</Link></li>)}</ul></nav>
          <nav aria-label="Footer"><ul>{([['/products', 'allPieces'], ['/weavers', 'weavers'], ['/designers', 'designers'], ['/cart', 'yourCart']] as const).map(([h, k]) => <li key={h}><Link href={h} className={a}>{t(k)}</Link></li>)}</ul></nav>
        </div>
        <p aria-hidden="true" className="select-none whitespace-nowrap px-[2vw] text-center font-display text-[13.4vw] font-bold leading-[1.05] tracking-[-.055em] text-saffron" lang="en">Weavers Nation</p>
        <p className="wrap py-6 text-[.95rem] text-[#c9cbe8]">{t('demoNote')}</p>
      </div>
    </footer>
  );
}
