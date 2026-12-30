import { NextResponse } from 'next/server';
import { getDb } from '@/db';
import { categories, weavers, productImages } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export interface ApiErrorEnvelope {
  error: {
    code: string;
    message: string;
    fields: Record<string, string>;
    requestId: string;
  };
}

export function createErrorEnvelope(
  code: string,
  message: string,
  fields: Record<string, string> = {},
  status = 400
) {
  const requestId = `req_${uuidv4().substring(0, 8)}`;
  const payload: ApiErrorEnvelope = {
    error: {
      code,
      message,
      fields,
      requestId,
    },
  };
  return NextResponse.json(payload, { status });
}

export interface WeaverPublishValidationInput {
  name?: string | null;
  slug?: string | null;
  profile_media_id?: string | null;
  location?: string | null;
  primary_craft?: string | null;
}

export function validateWeaverForPublish(input: WeaverPublishValidationInput) {
  const fields: Record<string, string> = {};

  if (!input.name || !input.name.trim()) {
    fields.name = 'Weaver name is required to publish.';
  }
  if (!input.slug || !input.slug.trim()) {
    fields.slug = 'Weaver slug is required to publish.';
  }
  if (!input.profile_media_id || !input.profile_media_id.trim()) {
    fields.profile_media_id = 'A profile media image is required to publish.';
  }
  if (!input.location || !input.location.trim()) {
    fields.location = 'Location is required to publish.';
  }
  if (!input.primary_craft || !input.primary_craft.trim()) {
    fields.primary_craft = 'Primary craft is required to publish.';
  }

  return {
    isValid: Object.keys(fields).length === 0,
    fields,
  };
}

export interface ProductPublishValidationInput {
  name?: string | null;
  slug?: string | null;
  sku?: string | null;
  price?: string | number | null;
  currency_code?: string | null;
  availability?: boolean | null;
  category_id?: string | null;
  weaver_id?: string | null;
  productId?: string;
  images?: Array<{ id?: string; is_primary?: boolean }>;
}

export async function validateProductForPublish(input: ProductPublishValidationInput) {
  const fields: Record<string, string> = {};

  if (!input.name || !input.name.trim()) {
    fields.name = 'Product name is required.';
  }
  if (!input.slug || !input.slug.trim()) {
    fields.slug = 'Product slug is required.';
  }
  if (!input.sku || !input.sku.trim()) {
    fields.sku = 'Product SKU is required.';
  }
  if (input.price === undefined || input.price === null || isNaN(Number(input.price)) || Number(input.price) < 0) {
    fields.price = 'Price must be a valid number greater than or equal to 0.';
  }
  if (!input.currency_code || !input.currency_code.trim()) {
    fields.currency_code = 'Currency code is required.';
  }
  if (input.availability === undefined || input.availability === null) {
    fields.availability = 'Availability status is required.';
  }

  const db = await getDb();

  // Validate active category
  if (!input.category_id) {
    fields.category_id = 'Category is required.';
  } else {
    const category = await db.query.categories.findFirst({
      where: eq(categories.id, input.category_id),
    });
    if (!category) {
      fields.category_id = 'Referenced category does not exist.';
    } else if (!category.is_active) {
      fields.category_id = 'Category must be active to publish this product.';
    }
  }

  // Validate published weaver
  if (!input.weaver_id) {
    fields.weaver_id = 'Weaver association is required.';
  } else {
    const weaver = await db.query.weavers.findFirst({
      where: eq(weavers.id, input.weaver_id),
    });
    if (!weaver) {
      fields.weaver_id = 'Referenced weaver does not exist.';
    } else if (weaver.status !== 'PUBLISHED') {
      fields.weaver_id = 'Weaver must have status PUBLISHED to publish this product.';
    }
  }

  // Validate primary image
  if (input.productId) {
    const primaryImg = await db.query.productImages.findFirst({
      where: and(
        eq(productImages.product_id, input.productId),
        eq(productImages.is_primary, true)
      ),
    });
    if (!primaryImg && (!input.images || !input.images.some(img => img.is_primary))) {
      fields.primaryImage = 'At least one primary image is required to publish.';
    }
  } else if (!input.images || !input.images.some(img => img.is_primary)) {
    fields.primaryImage = 'At least one primary image is required to publish.';
  }

  return {
    isValid: Object.keys(fields).length === 0,
    fields,
  };
}

