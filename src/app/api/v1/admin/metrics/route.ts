import { requireAdmin } from '@/lib/auth';
import { metrics } from '@/server/admin';
import { route } from '@/server/http';
export const dynamic = 'force-dynamic';
export const GET = route('admin.metrics', async (req) => {
  await requireAdmin(req);
  return metrics();
});
