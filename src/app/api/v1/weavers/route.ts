import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { weavers, media } from '@/db/schema';
import { eq, and, ilike, or } from 'drizzle-orm';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('query');
    const location = searchParams.get('location');
    const craft = searchParams.get('craft');

    const db = await getDb();
    const conditions = [eq(weavers.status, 'PUBLISHED')];

    if (query) {
      conditions.push(or(
        ilike(weavers.name, `%${query}%`),
        ilike(weavers.craft_tradition, `%${query}%`),
        ilike(weavers.short_description, `%${query}%`)
      )!);
    }
    if (location) {
      conditions.push(ilike(weavers.location, `%${location}%`));
    }
    if (craft) {
      conditions.push(or(
        ilike(weavers.primary_craft, `%${craft}%`),
        ilike(weavers.craft_tradition, `%${craft}%`)
      )!);
    }

    const allWeavers = await db.query.weavers.findMany({
      where: and(...conditions),
      orderBy: (weavers, { desc }) => [desc(weavers.featured), desc(weavers.created_at)],
    });

    // Populate media image URLs
    const mediaIds = allWeavers.map(w => w.profile_media_id).filter(Boolean) as string[];
    const mediaRecords = mediaIds.length > 0 
      ? await db.query.media.findMany() 
      : [];
    const mediaMap = new Map(mediaRecords.map(m => [m.id, m]));

    const enriched = allWeavers.map(w => ({
      ...w,
      profile_image: w.profile_media_id ? (mediaMap.get(w.profile_media_id)?.url || null) : null,
    }));

    return NextResponse.json(enriched);
  } catch (error: any) {
    return NextResponse.json({ error: { code: 'INTERNAL_ERROR', message: error.message } }, { status: 500 });
  }
}

