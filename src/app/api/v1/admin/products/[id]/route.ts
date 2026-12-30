import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/auth';
import { createErrorEnvelope } from '@/lib/validation';
import { getDb } from '@/db';
import { products, productImages, productVariants, media } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const isAuthed = await verifyAdminRequest(req);
  if (!isAuthed) {
    return createErrorEnvelope('UNAUTHORIZED', 'Admin authorization required.', {}, 401);
  }

  try {
    const db = await getDb();
    const found = await db.query.products.findFirst({
      where: eq(products.id, params.id),
      with: {
        category: true,
        weaver: true,
        designer: true,
        images: true,
        variants: true,
      },
    });

    if (!found) {
      return createErrorEnvelope('NOT_FOUND', 'Product not found.', {}, 404);
    }

    const allMedia = await db.query.media.findMany();
    const mediaMap = new Map(allMedia.map(m => [m.id, m.url]));

    const enrichedImages = found.images.map(img => ({
      ...img,
      url: mediaMap.get(img.media_id) || null,
    }));

    return NextResponse.json({
      ...found,
      images: enrichedImages,
    });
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

    const existing = await db.query.products.findFirst({
      where: eq(products.id, id),
    });

    if (!existing) {
      return createErrorEnvelope('NOT_FOUND', 'Product not found.', {}, 404);
    }

    const updates: Partial<typeof products.$inferInsert> = {
      updated_at: new Date(),
    };

    if (body.name !== undefined) updates.name = body.name;
    if (body.slug !== undefined) updates.slug = body.slug;
    if (body.sku !== undefined) updates.sku = body.sku;
    if (body.short_description !== undefined) updates.short_description = body.short_description;
    if (body.description !== undefined) updates.description = body.description;
    if (body.category_id !== undefined) updates.category_id = body.category_id;
    if (body.craft !== undefined) updates.craft = body.craft;
    if (body.price !== undefined) updates.price = String(body.price);
    if (body.currency_code !== undefined) updates.currency_code = body.currency_code;
    if (body.availability !== undefined) updates.availability = Boolean(body.availability);
    if (body.weaver_id !== undefined) updates.weaver_id = body.weaver_id;
    if (body.designer_id !== undefined) updates.designer_id = body.designer_id || null;
    if (body.featured !== undefined) updates.featured = Boolean(body.featured);
    if (body.status !== undefined) updates.status = body.status;

    await db.update(products).set(updates).where(eq(products.id, id));

    // Update images if provided
    if (Array.isArray(body.images)) {
      await db.delete(productImages).where(eq(productImages.product_id, id));
      for (let i = 0; i < body.images.length; i++) {
        const img = body.images[i];
        let mediaId = img.media_id;
        if (!mediaId && img.url) {
          mediaId = uuidv4();
          await db.insert(media).values({
            id: mediaId,
            url: img.url,
            alt_text: body.name || existing.name,
            mime_type: 'image/jpeg',
            size_bytes: 100000,
          });
        }
        if (mediaId) {
          await db.insert(productImages).values({
            id: uuidv4(),
            product_id: id,
            media_id: mediaId,
            sort_order: i,
            is_primary: Boolean(img.is_primary ?? (i === 0)),
          });
        }
      }
    }

    const updated = await db.query.products.findFirst({
      where: eq(products.id, id),
      with: {
        category: true,
        weaver: true,
        designer: true,
        images: true,
        variants: true,
      },
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    return createErrorEnvelope('INTERNAL_ERROR', error.message, {}, 500);
  }
}

