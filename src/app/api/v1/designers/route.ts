import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { designers } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function GET() {
  try {
    const db = await getDb();
    const allDesigners = await db.query.designers.findMany({
      where: eq(designers.status, 'PUBLISHED'),
      orderBy: (designers, { desc }) => [desc(designers.featured), desc(designers.created_at)],
    });

    const mediaRecords = await db.query.media.findMany();
    const mediaMap = new Map(mediaRecords.map(m => [m.id, m.url]));

    const enriched = allDesigners.map(d => ({
      ...d,
      profile_image: d.profile_media_id ? (mediaMap.get(d.profile_media_id) || null) : null,
    }));

    return NextResponse.json(enriched);
  } catch (error: any) {
    return NextResponse.json({ error: { code: 'INTERNAL_ERROR', message: error.message } }, { status: 500 });
  }
}

