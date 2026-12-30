import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/auth';
import { createErrorEnvelope } from '@/lib/validation';
import { getDb } from '@/db';
import { weavers } from '@/db/schema';
import { v4 as uuidv4 } from 'uuid';
import { desc } from 'drizzle-orm';

export async function GET(req: NextRequest) {
  const isAuthed = await verifyAdminRequest(req);
  if (!isAuthed) {
    return createErrorEnvelope('UNAUTHORIZED', 'Admin authorization required.', {}, 401);
  }

  try {
    const db = await getDb();
    const result = await db.query.weavers.findMany({
      orderBy: [desc(weavers.created_at)],
      with: {
        products: true,
      },
    });

    const mediaRecords = await db.query.media.findMany();
    const mediaMap = new Map(mediaRecords.map(m => [m.id, m.url]));

    const enriched = result.map(w => ({
      ...w,
      profile_image: w.profile_media_id ? (mediaMap.get(w.profile_media_id) || null) : null,
    }));

    return NextResponse.json(enriched);
  } catch (error: any) {
    return createErrorEnvelope('INTERNAL_ERROR', error.message, {}, 500);
  }
}

export async function POST(req: NextRequest) {
  const isAuthed = await verifyAdminRequest(req);
  if (!isAuthed) {
    return createErrorEnvelope('UNAUTHORIZED', 'Admin authorization required.', {}, 401);
  }

  try {
    const body = await req.json();
    const {
      name,
      slug,
      location,
      short_description,
      biography,
      craft_tradition,
      primary_craft,
      profile_media_id,
      featured,
    } = body;

    if (!name || !name.trim()) {
      return createErrorEnvelope('VALIDATION_ERROR', 'Name is required to create a weaver draft.', {
        name: 'Weaver name cannot be empty.',
      });
    }

    const finalSlug = slug && slug.trim() 
      ? slug.trim().toLowerCase().replace(/\s+/g, '-') 
      : name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const db = await getDb();
    const id = uuidv4();

    await db.insert(weavers).values({
      id,
      slug: finalSlug,
      name: name.trim(),
      location: location || null,
      short_description: short_description || null,
      biography: biography || null,
      craft_tradition: craft_tradition || null,
      primary_craft: primary_craft || null,
      profile_media_id: profile_media_id || null,
      featured: Boolean(featured),
      status: 'DRAFT',
    });

    const created = await db.query.weavers.findFirst({
      where: (w, { eq }) => eq(w.id, id),
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    if (error.message?.includes('unique') || error.code === '23505') {
      return createErrorEnvelope('VALIDATION_ERROR', 'A weaver with this slug already exists.', {
        slug: 'Slug must be unique.',
      });
    }
    return createErrorEnvelope('INTERNAL_ERROR', error.message, {}, 500);
  }
}

