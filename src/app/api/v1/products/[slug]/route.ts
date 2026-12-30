import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { products } from '@/db/schema';
import { eq, and } from 'drizzle-orm';

export async function GET(req: NextRequest, { params }: { params: { slug: string } }) {
  try {
    const { slug } = params;
    const db = await getDb();

    const product = await db.query.products.findFirst({
      where: and(eq(products.slug, slug), eq(products.status, 'PUBLISHED')),
      with: {
        category: true,
        weaver: true,
        designer: true,
        images: {
          orderBy: (images, { asc }) => [asc(images.sort_order)],
        },
        variants: {
          orderBy: (variants, { asc }) => [asc(variants.sku)],
        },
      },
    });

    if (!product) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: `Product '${slug}' not found.` } },
        { status: 404 }
      );
    }

    const allMedia = await db.query.media.findMany();
    const mediaMap = new Map(allMedia.map(m => [m.id, m.url]));

    const enrichedImages = product.images.map(img => ({
      ...img,
      url: mediaMap.get(img.media_id) || null,
    }));

    const primaryImg = product.images.find(img => img.is_primary) || product.images[0];

    const weaverImage = product.weaver?.profile_media_id 
      ? (mediaMap.get(product.weaver.profile_media_id) || null)
      : null;

    const designerImage = product.designer?.profile_media_id
      ? (mediaMap.get(product.designer.profile_media_id) || null)
      : null;

    return NextResponse.json({
      ...product,
      primary_image: primaryImg ? (mediaMap.get(primaryImg.media_id) || null) : null,
      images: enrichedImages,
      weaver: product.weaver ? {
        ...product.weaver,
        profile_image: weaverImage,
      } : null,
      designer: product.designer ? {
        ...product.designer,
        profile_image: designerImage,
      } : null,
    });
  } catch (error: any) {
    return NextResponse.json({ error: { code: 'INTERNAL_ERROR', message: error.message } }, { status: 500 });
  }
}

