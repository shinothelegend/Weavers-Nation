import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { weavers, products, productImages, media } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(req: NextRequest, { params }: { params: { slug: string } }) {
  try {
    const { slug } = params;
    const db = await getDb();

    const weaver = await db.query.weavers.findFirst({
      where: and(eq(weavers.slug, slug), eq(weavers.status, 'PUBLISHED')),
    });

    if (!weaver) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: `Weaver '${slug}' not found.` } },
        { status: 404 }
      );
    }

    // Profile image
    let profileImage = null;
    if (weaver.profile_media_id) {
      const med = await db.query.media.findFirst({
        where: eq(media.id, weaver.profile_media_id),
      });
      profileImage = med?.url || null;
    }

    // Published products by this weaver
    const weaverProducts = await db.query.products.findMany({
      where: and(eq(products.weaver_id, weaver.id), eq(products.status, 'PUBLISHED')),
      with: {
        category: true,
        images: true,
      },
    });

    // Resolve media for product images
    const allMedia = await db.query.media.findMany();
    const mediaMap = new Map(allMedia.map(m => [m.id, m.url]));

    const enrichedProducts = weaverProducts.map(p => ({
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
      ...weaver,
      profile_image: profileImage,
      products: enrichedProducts,
    });
  } catch (error: any) {
    return NextResponse.json({ error: { code: 'INTERNAL_ERROR', message: error.message } }, { status: 500 });
  }
}

