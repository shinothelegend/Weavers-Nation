import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/db';
import { products, categories, weavers, designers } from '@/db/schema';
import { eq, and, gte, lte, ilike, or, desc, asc } from 'drizzle-orm';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get('query');
    const categoryParam = searchParams.get('category');
    const minPrice = searchParams.get('minPrice');
    const maxPrice = searchParams.get('maxPrice');
    const weaverParam = searchParams.get('weaver');
    const designerParam = searchParams.get('designer');
    const available = searchParams.get('available');
    const sort = searchParams.get('sort') || 'newest';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const pageSize = Math.min(50, Math.max(1, parseInt(searchParams.get('pageSize') || '12', 10)));

    const db = await getDb();
    const conditions = [eq(products.status, 'PUBLISHED')];

    // Search query
    if (query) {
      conditions.push(
        or(
          ilike(products.name, `%${query}%`),
          ilike(products.description, `%${query}%`),
          ilike(products.short_description, `%${query}%`),
          ilike(products.craft, `%${query}%`)
        )!
      );
    }

    // Category filter by ID or slug
    if (categoryParam) {
      const cat = await db.query.categories.findFirst({
        where: or(eq(categories.id, categoryParam), eq(categories.slug, categoryParam)),
      });
      if (cat) {
        conditions.push(eq(products.category_id, cat.id));
      } else {
        // Return empty if unknown category
        return NextResponse.json({
          products: [],
          total: 0,
          page,
          pageSize,
          totalPages: 0,
        });
      }
    }

    // Weaver filter by ID or slug
    if (weaverParam) {
      const w = await db.query.weavers.findFirst({
        where: or(eq(weavers.id, weaverParam), eq(weavers.slug, weaverParam)),
      });
      if (w) {
        conditions.push(eq(products.weaver_id, w.id));
      } else {
        return NextResponse.json({
          products: [],
          total: 0,
          page,
          pageSize,
          totalPages: 0,
        });
      }
    }

    // Designer filter by ID or slug
    if (designerParam) {
      const d = await db.query.designers.findFirst({
        where: or(eq(designers.id, designerParam), eq(designers.slug, designerParam)),
      });
      if (d) {
        conditions.push(eq(products.designer_id, d.id));
      }
    }

    // Availability
    if (available !== null && available !== undefined) {
      if (available === 'true') {
        conditions.push(eq(products.availability, true));
      } else if (available === 'false') {
        conditions.push(eq(products.availability, false));
      }
    }

    // Price range
    if (minPrice && !isNaN(Number(minPrice))) {
      conditions.push(gte(products.price, minPrice));
    }
    if (maxPrice && !isNaN(Number(maxPrice))) {
      conditions.push(lte(products.price, maxPrice));
    }

    // Sorting
    let orderByClause;
    switch (sort) {
      case 'price-asc':
        orderByClause = [asc(products.price)];
        break;
      case 'price-desc':
        orderByClause = [desc(products.price)];
        break;
      case 'featured':
        orderByClause = [desc(products.featured), desc(products.created_at)];
        break;
      case 'newest':
      default:
        orderByClause = [desc(products.created_at)];
        break;
    }

    const allFiltered = await db.query.products.findMany({
      where: and(...conditions),
      orderBy: orderByClause,
      with: {
        category: true,
        weaver: true,
        designer: true,
        images: true,
        variants: true,
      },
    });

    const total = allFiltered.length;
    const totalPages = Math.ceil(total / pageSize);
    const paginated = allFiltered.slice((page - 1) * pageSize, page * pageSize);

    // Resolve media map
    const mediaRecords = await db.query.media.findMany();
    const mediaMap = new Map(mediaRecords.map(m => [m.id, m.url]));

    const enriched = paginated.map(p => {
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

    return NextResponse.json({
      products: enriched,
      total,
      page,
      pageSize,
      totalPages,
    });
  } catch (error: any) {
    return NextResponse.json({ error: { code: 'INTERNAL_ERROR', message: error.message } }, { status: 500 });
  }
}

