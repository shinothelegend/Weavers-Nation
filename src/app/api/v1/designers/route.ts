import { route } from '@/server/http';
import { listDesigners } from '@/server/catalog';
export const dynamic = 'force-dynamic';
export const GET = route('designers.list', async (req) => listDesigners(new URL(req.url).searchParams));
