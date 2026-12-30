import { requireAdmin } from '@/lib/auth';
import { ACTIONS, isEntity, transition, type Action } from '@/server/admin';
import { notFound, route } from '@/server/http';

export const POST = route<{ entity: string; id: string; action: string }>('admin.transition', async (req, { params }) => {
  await requireAdmin(req);
  if (!isEntity(params.entity) || !ACTIONS.includes(params.action as Action)) throw notFound('Page');
  return transition(params.entity, params.id, params.action as Action);
});
