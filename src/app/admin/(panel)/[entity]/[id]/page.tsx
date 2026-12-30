import { notFound } from 'next/navigation';
import { getOne, isEntity, listAll } from '@/server/admin';
import { ApiError } from '@/server/http';
import { Editor } from '@/components/admin/Editor';

export const metadata = { title: 'Edit' };
export default async function EditPage({ params }: { params: { entity: string; id: string } }) {
  const { entity, id } = params;
  if (!isEntity(entity)) notFound();
  const record = id === 'new' ? null : await getOne(entity, id).catch((e) => { if (e instanceof ApiError) return undefined; throw e; });
  if (record === undefined) notFound();
  const pick = async (e: 'weavers' | 'designers' | 'categories') => (await listAll(e)).map((r) => ({ id: r.id, name: r.name, status: r.status })).sort((a, b) => a.name.localeCompare(b.name));
  const [weavers, designers, categories] = entity === 'products' ? await Promise.all([pick('weavers'), pick('designers'), pick('categories')]) : [[], [], []];
  return <Editor key={id} entity={entity} record={record && JSON.parse(JSON.stringify(record))} options={{ weaverId: weavers, designerId: designers, categoryId: categories }} />;
}
