import { route } from '@/server/http';
import { listProducts } from '@/server/catalog';
export const dynamic = 'force-dynamic';
export const GET = route('products.list', async (req) => listProducts(new URL(req.url).searchParams));
