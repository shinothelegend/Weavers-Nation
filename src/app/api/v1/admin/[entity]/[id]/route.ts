import { requireAdmin } from '@/lib/auth';
import { getOne, isEntity, save } from '@/server/admin';
import { notFound, route } from '@/server/http';
export const dynamic = 'force-dynamic';
type P = { entity: string; id: string };

export const GET = route<P>('admin.get', async (req, { params }) => {
  await requireAdmin(req);
  if (!isEntity(params.entity)) throw notFound('Page');
  return getOne(params.entity, params.id);
});

export const PATCH = route<P>('admin.update', async (req, { params }) => {
  await requireAdmin(req);
  if (!isEntity(params.entity)) throw notFound('Page');
  return save(params.entity, await req.json(), params.id);
});
