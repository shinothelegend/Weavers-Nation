import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/auth';
import { createErrorEnvelope, validateWeaverForPublish } from '@/lib/validation';
import { getDb } from '@/db';
import { weavers } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const isAuthed = await verifyAdminRequest(req);
  if (!isAuthed) {
    return createErrorEnvelope('UNAUTHORIZED', 'Admin authorization required.', {}, 401);
  }

  try {
    const { id } = params;
    const db = await getDb();

    let bodyData: any = {};
    try {
      bodyData = await req.json();
    } catch {
      // Body is optional if weaver already has data
    }

    const existing = await db.query.weavers.findFirst({
      where: eq(weavers.id, id),
    });

    if (!existing) {
      return createErrorEnvelope('NOT_FOUND', 'Weaver not found.', {}, 404);
    }

    // Merge existing with any passed updates
    const merged = {
      name: bodyData.name ?? existing.name,
      slug: bodyData.slug ?? existing.slug,
      location: bodyData.location ?? existing.location,
      short_description: bodyData.short_description ?? existing.short_description,
      biography: bodyData.biography ?? existing.biography,
      craft_tradition: bodyData.craft_tradition ?? existing.craft_tradition,
      primary_craft: bodyData.primary_craft ?? existing.primary_craft,
      profile_media_id: bodyData.profile_media_id ?? existing.profile_media_id,
      featured: bodyData.featured ?? existing.featured,
    };

    // Strict validation per Section 3.2
    const validation = validateWeaverForPublish(merged);
    if (!validation.isValid) {
      return createErrorEnvelope(
        'VALIDATION_ERROR',
        'Weaver cannot be published due to missing required fields.',
        validation.fields,
        400
      );
    }

    await db.update(weavers).set({
      ...merged,
      status: 'PUBLISHED',
      updated_at: new Date(),
    }).where(eq(weavers.id, id));

    const updated = await db.query.weavers.findFirst({
      where: eq(weavers.id, id),
    });

    return NextResponse.json({
      success: true,
      message: 'Weaver published successfully.',
      weaver: updated,
    });
  } catch (error: any) {
    return createErrorEnvelope('INTERNAL_ERROR', error.message, {}, 500);
  }
}

