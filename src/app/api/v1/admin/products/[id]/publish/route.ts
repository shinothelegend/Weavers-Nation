import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/auth';
import { createErrorEnvelope, validateProductForPublish } from '@/lib/validation';
import { getDb } from '@/db';
import { products, productImages, media } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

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
      // Optional body
    }

    const existing = await db.query.products.findFirst({
      where: eq(products.id, id),
      with: {
        images: true,
      },
    });

    if (!existing) {
      return createErrorEnvelope('NOT_FOUND', 'Product not found.', {}, 404);
    }

    // If images are provided in the publish payload, persist them first so validation checks current state
    if (Array.isArray(bodyData.images) && bodyData.images.length > 0) {
      await db.delete(productImages).where(eq(productImages.product_id, id));
      for (let i = 0; i < bodyData.images.length; i++) {
        const img = bodyData.images[i];
        let mediaId = img.media_id;
        if (!mediaId && img.url) {
          mediaId = uuidv4();
          await db.insert(media).values({
            id: mediaId,
            url: img.url,
            alt_text: bodyData.name || existing.name,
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

    const merged = {
      productId: id,
      name: bodyData.name ?? existing.name,
      slug: bodyData.slug ?? existing.slug,
      sku: bodyData.sku ?? existing.sku,
      price: bodyData.price ?? existing.price,
      currency_code: bodyData.currency_code ?? existing.currency_code,
      availability: bodyData.availability ?? existing.availability,
      category_id: bodyData.category_id ?? existing.category_id,
      weaver_id: bodyData.weaver_id ?? existing.weaver_id,
      images: bodyData.images ?? existing.images,
    };

    // Strict validation Section 3.3
    const validation = await validateProductForPublish(merged);
    if (!validation.isValid) {
      return createErrorEnvelope(
        'VALIDATION_ERROR',
        'Product cannot be published.',
        validation.fields,
        400
      );
    }

    await db.update(products).set({
      name: merged.name,
      slug: merged.slug,
      sku: merged.sku,
      price: String(merged.price),
      currency_code: merged.currency_code,
      availability: merged.availability,
      category_id: merged.category_id,
      weaver_id: merged.weaver_id,
      designer_id: bodyData.designer_id !== undefined ? (bodyData.designer_id || null) : existing.designer_id,
      short_description: bodyData.short_description ?? existing.short_description,
      description: bodyData.description ?? existing.description,
      craft: bodyData.craft ?? existing.craft,
      featured: bodyData.featured !== undefined ? Boolean(bodyData.featured) : existing.featured,
      status: 'PUBLISHED',
      updated_at: new Date(),
    }).where(eq(products.id, id));

    const updated = await db.query.products.findFirst({
      where: eq(products.id, id),
      with: {
        category: true,
        weaver: true,
        designer: true,
        images: true,
      },
    });

    return NextResponse.json({
      success: true,
      message: 'Product published successfully.',
      product: updated,
    });
  } catch (error: any) {
    return createErrorEnvelope('INTERNAL_ERROR', error.message, {}, 500);
  }
}

