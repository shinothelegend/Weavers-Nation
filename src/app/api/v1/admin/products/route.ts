import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/auth';
import { createErrorEnvelope } from '@/lib/validation';
import { getDb } from '@/db';
import { products, productImages, productVariants, media } from '@/db/schema';
import { v4 as uuidv4 } from 'uuid';
import { desc } from 'drizzle-orm';

export async function GET(req: NextRequest) {
  const isAuthed = await verifyAdminRequest(req);
  if (!isAuthed) {
    return createErrorEnvelope('UNAUTHORIZED', 'Admin authorization required.', {}, 401);
  }

  try {
    const db = await getDb();
    const result = await db.query.products.findMany({
      orderBy: [desc(products.created_at)],
      with: {
        category: true,
        weaver: true,
        designer: true,
        images: true,
        variants: true,
      },
    });

    const mediaRecords = await db.query.media.findMany();
    const mediaMap = new Map(mediaRecords.map(m => [m.id, m.url]));

    const enriched = result.map(p => {
      const primaryImg = p.images.find(img => img.is_primary) || p.images[0];
      return {
        ...p,
        images: p.images.map(img => ({
          ...img,
          url: mediaMap.get(img.media_id) || null,
        })),
        primary_image: primaryImg ? (mediaMap.get(primaryImg.media_id) || null) : null,
      };
    });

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
      sku,
      short_description,
      description,
      category_id,
      craft,
      price,
      currency_code,
      availability,
      weaver_id,
      designer_id,
      featured,
      images, // array of { url or media_id, is_primary }
      variants, // array of { sku, attributes_json, price_override, stock_qty }
    } = body;

    if (!name || !name.trim()) {
      return createErrorEnvelope('VALIDATION_ERROR', 'Name is required to create a product draft.', {
        name: 'Product name cannot be empty.',
      });
    }

    const finalSlug = slug && slug.trim()
      ? slug.trim().toLowerCase().replace(/\s+/g, '-')
      : name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const finalSku = sku && sku.trim()
      ? sku.trim().toUpperCase()
      : `WN-SKU-${Math.floor(1000 + Math.random() * 9000)}`;

    const db = await getDb();
    const id = uuidv4();

    await db.insert(products).values({
      id,
      slug: finalSlug,
      sku: finalSku,
      name: name.trim(),
      short_description: short_description || null,
      description: description || null,
      category_id: category_id || '',
      craft: craft || null,
      price: price ? String(price) : '0.00',
      currency_code: currency_code || 'USD',
      availability: availability !== undefined ? Boolean(availability) : true,
      weaver_id: weaver_id || '',
      designer_id: designer_id || null,
      featured: Boolean(featured),
      status: 'DRAFT',
    });

    // Handle images if provided
    if (Array.isArray(images)) {
      for (let i = 0; i < images.length; i++) {
        const img = images[i];
        let mediaId = img.media_id;
        if (!mediaId && img.url) {
          mediaId = uuidv4();
          await db.insert(media).values({
            id: mediaId,
            url: img.url,
            alt_text: img.alt_text || name,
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

    // Handle variants if provided
    if (Array.isArray(variants)) {
      for (const v of variants) {
        if (v.sku && v.attributes_json) {
          await db.insert(productVariants).values({
            id: uuidv4(),
            product_id: id,
            sku: v.sku,
            attributes_json: v.attributes_json,
            price_override: v.price_override ? String(v.price_override) : null,
            available: v.available !== undefined ? Boolean(v.available) : true,
            stock_qty: v.stock_qty ? Number(v.stock_qty) : null,
          });
        }
      }
    }

    const created = await db.query.products.findFirst({
      where: (p, { eq }) => eq(p.id, id),
      with: {
        category: true,
        weaver: true,
        designer: true,
        images: true,
        variants: true,
      },
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error: any) {
    if (error.message?.includes('unique') || error.code === '23505') {
      return createErrorEnvelope('VALIDATION_ERROR', 'A product with this slug or SKU already exists.', {
        slugOrSku: 'Slug and SKU must be unique across all products.',
      });
    }
    return createErrorEnvelope('INTERNAL_ERROR', error.message, {}, 500);
  }
}

