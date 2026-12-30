import { notFound } from 'next/navigation';
import { isEntity, listAll } from '@/server/admin';
import { AdminList } from '@/components/admin/AdminList';

export function generateMetadata({ params }: { params: { entity: string } }) { return { title: params.entity[0].toUpperCase() + params.entity.slice(1) }; }
export default async function ListPage({ params, searchParams }: { params: { entity: string }; searchParams: { status?: string; q?: string } }) {
  if (!isEntity(params.entity)) notFound();
  return <AdminList key={`${params.entity} ${searchParams.status || ''} ${searchParams.q || ''}`} entity={params.entity} rows={await listAll(params.entity)} initial={searchParams.status} find={searchParams.q} />;
}
