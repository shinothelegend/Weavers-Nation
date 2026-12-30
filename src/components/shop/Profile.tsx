import type { ProductCardView } from '@/server/catalog';
import type { T } from '@/i18n/dict';
import { town } from '@/lib/towns';
import { Photo } from '@/components/ui/Photo';
import { ProductCard } from './ProductCard';

interface Props {
  t: T; name: string; location: string | null; role: string | null; short: string | null; image: string | null; tags: string[];
  biography: string | null; sections: [string, string | null][]; gallery: { url: string; alt: string }[]; products: ProductCardView[]; quote?: string | null;
}
const Paras = ({ text }: { text: string }) => <>{text.split(/\n+/).map((x) => <p key={x}>{x}</p>)}</>;

export function Profile({ t, name, location, role, short, image, tags, biography, sections, gallery, products, quote }: Props) {
  const p = town(location);
  return (
    <article>
      <header className="on-dark bg-navy text-white">
        <div className="wrap grid items-end gap-8 pt-10 sm:grid-cols-[minmax(0,420px)_1fr] sm:gap-14 sm:pt-14">
          <Photo src={image} alt={name} eager sizes="(min-width:640px) 420px, 100vw" className="jharokha mx-auto aspect-[4/5] w-full max-w-[420px]" />
          <div className="pb-10 sm:pb-16">
            {p.native && <p lang={p.lang} dir="auto" className="w-fit text-[1.7rem] font-bold leading-snug text-saffron-light sm:text-[2.2rem]">{p.native}</p>}
            <h1 className="font-display text-[2.7rem] leading-[1.05] sm:text-[4.2rem]">{name}</h1>
            <p className="mt-4 text-[1.2rem]">{[role, location].filter(Boolean).join(' · ')}</p>
            {short && <p className="mt-4 max-w-[46ch] text-[1.2rem] text-[#e3e4f5]">{short}</p>}
            {tags.length > 0 && <ul className="mt-6 flex flex-wrap gap-2">{tags.map((x) => <li key={x} className="rounded-full bg-white/10 px-4 py-1.5 font-medium">{x}</li>)}</ul>}
          </div>
        </div>
      </header>
      <div className="border-ikat" aria-hidden="true" />
      {quote && <blockquote className="wrap pt-16 sm:pt-24"><p className="max-w-[24ch] font-display text-[2rem] leading-[1.18] text-navy sm:text-[3.2rem]">{quote}</p></blockquote>}
      <div className="wrap grid gap-10 pt-14 text-[1.12rem] sm:pt-20 lg:grid-cols-[1.2fr_1fr] lg:gap-20">
        {biography && <div className="max-w-[62ch] space-y-5"><Paras text={biography} /></div>}
        <div className="space-y-9">{sections.filter(([, v]) => v).map(([h, v]) => <section key={h}><h2 className="mb-2 text-[1.3rem] font-bold text-navy">{h}</h2><div className="space-y-4"><Paras text={v!} /></div></section>)}</div>
      </div>
      {gallery.length > 0 && <div className="wrap scroll-x gap-4 pt-16 sm:grid sm:auto-cols-fr sm:grid-flow-col">{gallery.map((g) => <Photo key={g.url} src={g.url} alt={g.alt} sizes="(min-width:640px) 420px, 80vw" className="aspect-[4/3] w-[80vw] shrink-0 snap-center rounded-card sm:w-auto" />)}</div>}
      <section className="wrap pt-20"><h2 className="h-sec mb-8">{t('piecesBy')}: {name}</h2>
        {products.length ? <div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-4">{products.map((x) => <ProductCard key={x.id} p={x} t={t} />)}</div> : <p className="text-[1.1rem]">{t('noPieces')}</p>}
      </section>
    </article>
  );
}
