import { route } from '@/server/http';
import { listCategories } from '@/server/catalog';
export const dynamic = 'force-dynamic';
export const GET = route('categories.list', listCategories);
