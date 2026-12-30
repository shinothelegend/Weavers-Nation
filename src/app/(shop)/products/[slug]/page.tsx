import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { currentAdmin } from '@/lib/auth';
import { getProduct, relatedProducts } from '@/server/catalog';
import { getT } from '@/i18n/server';
import { town } from '@/lib/towns';
import { Buy, Gallery } from '@/components/shop/Product';
import { PreviewBar } from '@/components/shop/PreviewBar';
import { ProductCard } from '@/components/shop/ProductCard';
import { Photo } from '@/components/ui/Photo';

export const dynamic = 'force-dynamic';
type Props = { params: { slug: string }; searchParams: { preview?: string } };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getProduct(params.slug);
  return p ? { title: p.name, description: p.shortDescription || undefined, openGraph: { images: p.image ? [p.image] : [] } } : { title: 'Not found', robots: { index: false } };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const preview = !!searchParams.preview && !!(await currentAdmin());
  const p = await getProduct(params.slug, preview);
  if (!p) notFound();
  const t = getT();
  const related = await relatedProducts(p.slug);
  const rows = (['material', 'color', 'dimensions', 'weave', 'origin', 'care'] as const).map((k) => [t(k), p.attributes[k]] as const).filter(([, v]) => v);
  const where = town(p.weaver?.location);
  return (
    <>
      {preview && <PreviewBar status={p.status} />}
      <div className="wrap lg:grid lg:grid-cols-[1.08fr_1fr] lg:gap-16 lg:pt-10">
        <div className="lg:sticky lg:top-[108px] lg:self-start"><Gallery images={p.images} name={p.name} /></div>
        <div className="pt-6 lg:pt-1">
          <p className="flex flex-wrap gap-x-2 text-[1.02rem]">{p.category && <Link href={`/products?category=${p.category.slug}`} className="link inline-block py-1.5">{t.cat(p.category)}</Link>}{p.craft && <Link href={`/products?craft=${encodeURIComponent(p.craft)}`} className="link inline-block py-1.5">{p.craft}</Link>}</p>
          <h1 className="mt-1 font-display text-[2rem] leading-[1.13] text-navy sm:text-[2.6rem]">{p.name}</h1>
          {p.shortDescription && <p className="mt-4 text-[1.13rem]">{p.shortDescription}</p>}
          <Buy p={p} />
          <div className="mt-9 divide-y divide-line border-y border-line">
            {p.weaver && (
              <Link href={`/weavers/${p.weaver.slug}`} className="group flex items-center gap-5 py-5">
                <Photo src={p.weaver.image} alt="" sizes="96px" className="jharokha h-[115px] w-[92px] shrink-0" />
                <span className="flex-1"><span className="block text-[1rem] text-navy-soft">{t('by')}</span><span className="block text-[1.3rem] font-bold leading-tight text-navy">{p.weaver.name}</span><span className="block">{where.native && <span lang={where.lang}>{where.native}, </span>}{p.weaver.location}</span></span>
                <ArrowRight className="shrink-0 text-navy transition-transform group-hover:translate-x-1.5" />
              </Link>
            )}
            {p.designer && (
              <Link href={`/designers/${p.designer.slug}`} className="group flex items-center gap-5 py-4">
                <Photo src={p.designer.image} alt="" sizes="60px" className="h-[60px] w-[60px] shrink-0 rounded-full" />
                <span className="flex-1"><span className="block text-[1rem] text-navy-soft">{t('designedBy')}</span><span className="block text-[1.15rem] font-bold leading-tight text-navy">{p.designer.name}</span></span>
                <ArrowRight className="shrink-0 text-navy transition-transform group-hover:translate-x-1.5" />
              </Link>
            )}
          </div>
          {p.description && <section className="mt-9"><h2 className="mb-3 text-[1.35rem] font-bold text-navy">{t('story')}</h2><div className="space-y-4 text-[1.08rem]">{p.description.split(/\n+/).map((x) => <p key={x}>{x}</p>)}</div></section>}
          {rows.length > 0 && <section className="mt-9"><h2 className="mb-2 text-[1.35rem] font-bold text-navy">{t('details')}</h2>
            <dl className="divide-y divide-line">{rows.map(([k, v]) => <div key={k} className="grid grid-cols-[118px_1fr] gap-4 py-3"><dt className="text-navy-soft">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl></section>}
          {p.provenance && <section className="mt-9 rounded-card bg-leaf-tint p-6"><h2 className="mb-2 text-[1.2rem] font-bold text-leaf-deep">{t('provenance')}</h2><p className="text-[1.05rem]">{p.provenance}</p></section>}
        </div>
      </div>
      {related.length > 0 && <section className="wrap pt-24"><h2 className="h-sec mb-8">{t('related')}</h2><div className="grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 lg:grid-cols-4">{related.map((r) => <ProductCard key={r.id} p={r} t={t} />)}</div></section>}
    </>
  );
}
