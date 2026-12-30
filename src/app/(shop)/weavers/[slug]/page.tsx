import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { currentAdmin } from '@/lib/auth';
import { getWeaver } from '@/server/catalog';
import { getT } from '@/i18n/server';
import { PreviewBar } from '@/components/shop/PreviewBar';
import { Profile } from '@/components/shop/Profile';

export const dynamic = 'force-dynamic';
type Props = { params: { slug: string }; searchParams: { preview?: string } };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const w = await getWeaver(params.slug);
  return w ? { title: `${w.name}, ${w.location}`, description: w.shortDescription || undefined } : { title: 'Not found', robots: { index: false } };
}
export default async function WeaverPage({ params, searchParams }: Props) {
  const preview = !!searchParams.preview && !!(await currentAdmin());
  const w = await getWeaver(params.slug, preview);
  if (!w) notFound();
  const t = getT();
  return <>{preview && <PreviewBar status={w.status} />}<Profile t={t} name={w.name} location={w.location} role={w.primaryCraft} short={w.shortDescription} image={w.image} tags={w.tags} biography={w.biography} sections={[[t('tradition'), w.craftTradition], [t('background'), w.background]]} gallery={w.gallery} products={w.products} /></>;
}
