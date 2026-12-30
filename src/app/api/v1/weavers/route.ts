import { route } from '@/server/http';
import { listWeavers } from '@/server/catalog';
export const dynamic = 'force-dynamic';
export const GET = route('weavers.list', async (req) => listWeavers(new URL(req.url).searchParams));
