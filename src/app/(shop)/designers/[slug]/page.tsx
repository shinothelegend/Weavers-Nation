import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { currentAdmin } from '@/lib/auth';
import { getDesigner } from '@/server/catalog';
import { getT } from '@/i18n/server';
import { PreviewBar } from '@/components/shop/PreviewBar';
import { Profile } from '@/components/shop/Profile';

export const dynamic = 'force-dynamic';
type Props = { params: { slug: string }; searchParams: { preview?: string } };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await getDesigner(params.slug);
  return d ? { title: d.name, description: d.shortDescription || undefined } : { title: 'Not found', robots: { index: false } };
}
export default async function DesignerPage({ params, searchParams }: Props) {
  const preview = !!searchParams.preview && !!(await currentAdmin());
  const d = await getDesigner(params.slug, preview);
  if (!d) notFound();
  const t = getT();
  return <>{preview && <PreviewBar status={d.status} />}<Profile t={t} name={d.name} location={d.location} role={d.specialization} short={d.shortDescription} image={d.image} tags={d.tags} biography={d.biography} quote={d.designPhilosophy} sections={[]} gallery={d.gallery} products={d.products} /></>;
}
