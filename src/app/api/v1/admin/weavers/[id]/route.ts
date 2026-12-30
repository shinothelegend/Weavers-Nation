import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/auth';
import { createErrorEnvelope } from '@/lib/validation';
import { getDb } from '@/db';
import { weavers } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const isAuthed = await verifyAdminRequest(req);
  if (!isAuthed) {
    return createErrorEnvelope('UNAUTHORIZED', 'Admin authorization required.', {}, 401);
  }

  try {
    const db = await getDb();
    const found = await db.query.weavers.findFirst({
      where: eq(weavers.id, params.id),
      with: { products: true },
    });
    if (!found) {
      return createErrorEnvelope('NOT_FOUND', 'Weaver not found.', {}, 404);
    }
    return NextResponse.json(found);
  } catch (error: any) {
    return createErrorEnvelope('INTERNAL_ERROR', error.message, {}, 500);
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const isAuthed = await verifyAdminRequest(req);
  if (!isAuthed) {
    return createErrorEnvelope('UNAUTHORIZED', 'Admin authorization required.', {}, 401);
  }

  try {
    const { id } = params;
    const body = await req.json();
    const db = await getDb();

    const existing = await db.query.weavers.findFirst({
      where: eq(weavers.id, id),
    });

    if (!existing) {
      return createErrorEnvelope('NOT_FOUND', 'Weaver not found.', {}, 404);
    }

    const updates: Partial<typeof weavers.$inferInsert> = {
      updated_at: new Date(),
    };

    if (body.name !== undefined) updates.name = body.name;
    if (body.slug !== undefined) updates.slug = body.slug;
    if (body.location !== undefined) updates.location = body.location;
    if (body.short_description !== undefined) updates.short_description = body.short_description;
    if (body.biography !== undefined) updates.biography = body.biography;
    if (body.craft_tradition !== undefined) updates.craft_tradition = body.craft_tradition;
    if (body.primary_craft !== undefined) updates.primary_craft = body.primary_craft;
    if (body.profile_media_id !== undefined) updates.profile_media_id = body.profile_media_id;
    if (body.featured !== undefined) updates.featured = Boolean(body.featured);
    if (body.status !== undefined) updates.status = body.status;

    await db.update(weavers).set(updates).where(eq(weavers.id, id));

    const updated = await db.query.weavers.findFirst({
      where: eq(weavers.id, id),
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    return createErrorEnvelope('INTERNAL_ERROR', error.message, {}, 500);
  }
}

