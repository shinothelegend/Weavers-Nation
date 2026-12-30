import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { designers, products, media } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(req: NextRequest, { params }: { params: { slug: string } }) {
  try {
    const { slug } = params;
    const db = await getDb();

    const designer = await db.query.designers.findFirst({
      where: and(eq(designers.slug, slug), eq(designers.status, 'PUBLISHED')),
    });

    if (!designer) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: `Designer '${slug}' not found.` } },
        { status: 404 }
      );
    }

    const allMedia = await db.query.media.findMany();
    const mediaMap = new Map(allMedia.map(m => [m.id, m.url]));

    const designerProducts = await db.query.products.findMany({
      where: and(eq(products.designer_id, designer.id), eq(products.status, 'PUBLISHED')),
      with: {
        category: true,
        images: true,
      },
    });

    const enrichedProducts = designerProducts.map(p => ({
      ...p,
      images: p.images.map(img => ({
        ...img,
        url: mediaMap.get(img.media_id) || null,
      })),
      primary_image: p.images.find(img => img.is_primary)
        ? mediaMap.get(p.images.find(img => img.is_primary)!.media_id)
        : null,
    }));

    return NextResponse.json({
      ...designer,
      profile_image: designer.profile_media_id ? (mediaMap.get(designer.profile_media_id) || null) : null,
      products: enrichedProducts,
    });
  } catch (error: any) {
    return NextResponse.json({ error: { code: 'INTERNAL_ERROR', message: error.message } }, { status: 500 });
  }
}

