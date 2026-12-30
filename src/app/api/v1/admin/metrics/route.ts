import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/auth';
import { createErrorEnvelope } from '@/lib/validation';
import { getDb } from '@/db';
import { weavers, designers, products, categories } from '@/db/schema';
import { eq, count } from 'drizzle-orm';

export async function GET(req: NextRequest) {
  const isAuthed = await verifyAdminRequest(req);
  if (!isAuthed) {
    return createErrorEnvelope('UNAUTHORIZED', 'Admin authorization required.', {}, 401);
  }

  try {
    const db = await getDb();

    const allWeavers = await db.select({ count: count() }).from(weavers);
    const allDesigners = await db.select({ count: count() }).from(designers);
    const allProducts = await db.select({ count: count() }).from(products);
    const publishedProducts = await db.select({ count: count() }).from(products).where(eq(products.status, 'PUBLISHED'));
    const publishedWeavers = await db.select({ count: count() }).from(weavers).where(eq(weavers.status, 'PUBLISHED'));
    const allCategories = await db.select({ count: count() }).from(categories);

    return NextResponse.json({
      totalWeavers: Number(allWeavers[0]?.count || 0),
      publishedWeavers: Number(publishedWeavers[0]?.count || 0),
      totalDesigners: Number(allDesigners[0]?.count || 0),
      totalProducts: Number(allProducts[0]?.count || 0),
      publishedProducts: Number(publishedProducts[0]?.count || 0),
      totalCategories: Number(allCategories[0]?.count || 0),
    });
  } catch (error: any) {
    return createErrorEnvelope('INTERNAL_ERROR', error.message, {}, 500);
  }
}

