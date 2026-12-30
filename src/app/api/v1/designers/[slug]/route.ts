import { notFound, route } from '@/server/http';
import { getDesigner } from '@/server/catalog';
export const dynamic = 'force-dynamic';
export const GET = route<{ slug: string }>('designers.get', async (_req, { params }) => {
  const d = await getDesigner(params.slug);
  if (!d) throw notFound('Designer');
  return d;
});
