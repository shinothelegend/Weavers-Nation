import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { isEntity, listAll, save } from '@/server/admin';
import { notFound, route } from '@/server/http';
export const dynamic = 'force-dynamic';

export const GET = route<{ entity: string }>('admin.list', async (req, { params }) => {
  await requireAdmin(req);
  if (!isEntity(params.entity)) throw notFound('Page');
  return { items: await listAll(params.entity) };
});

/** Creates a draft. Publishing is always a separate, validated step. */
export const POST = route<{ entity: string }>('admin.create', async (req, { params }) => {
  await requireAdmin(req);
  if (!isEntity(params.entity)) throw notFound('Page');
  return NextResponse.json(await save(params.entity, await req.json()), { status: 201 });
});
