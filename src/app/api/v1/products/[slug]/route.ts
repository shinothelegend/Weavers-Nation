import { notFound, route } from '@/server/http';
import { getProduct } from '@/server/catalog';
export const dynamic = 'force-dynamic';
export const GET = route<{ slug: string }>('products.get', async (_req, { params }) => {
  const p = await getProduct(params.slug);
  if (!p) throw notFound('Product');
  return p;
});
