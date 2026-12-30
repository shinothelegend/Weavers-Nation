import { notFound, route } from '@/server/http';
import { getWeaver } from '@/server/catalog';
export const dynamic = 'force-dynamic';
export const GET = route<{ slug: string }>('weavers.get', async (_req, { params }) => {
  const w = await getWeaver(params.slug);
  if (!w) throw notFound('Weaver');
  return w;
});
