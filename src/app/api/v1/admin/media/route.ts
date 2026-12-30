import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminRequest } from '@/lib/auth';
import { createErrorEnvelope } from '@/lib/validation';
import { getDb } from '@/db';
import { media } from '@/db/schema';
import { v4 as uuidv4 } from 'uuid';
import * as fs from 'fs';
import * as path from 'path';

export async function POST(req: NextRequest) {
  const isAuthed = await verifyAdminRequest(req);
  if (!isAuthed) {
    return createErrorEnvelope('UNAUTHORIZED', 'Admin authorization required.', {}, 401);
  }

  try {
    const contentType = req.headers.get('content-type') || '';
    const db = await getDb();
    const mediaId = uuidv4();

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const file = formData.get('file') as File | null;
      const altText = (formData.get('alt_text') as string) || 'Artisanal Media';

      if (!file) {
        return createErrorEnvelope('VALIDATION_ERROR', 'No file provided in form data.', {
          file: 'File is required',
        });
      }

      // MIME validation per Phase 1.2
      const allowedMimes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif'];
      if (!allowedMimes.includes(file.type)) {
        return createErrorEnvelope('INVALID_MEDIA', 'Invalid file type. Allowed: JPEG, PNG, WEBP, AVIF, GIF', {
          mimeType: `Received ${file.type}`,
        });
      }

      const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }

      const ext = path.extname(file.name) || '.jpg';
      const fileName = `${mediaId}${ext}`;
      const filePath = path.join(uploadsDir, fileName);

      const buffer = Buffer.from(await file.arrayBuffer());
      fs.writeFileSync(filePath, buffer);

      const publicUrl = `/uploads/${fileName}`;

      await db.insert(media).values({
        id: mediaId,
        url: publicUrl,
        alt_text: altText,
        mime_type: file.type,
        size_bytes: buffer.length,
      });

      return NextResponse.json({
        id: mediaId,
        url: publicUrl,
        alt_text: altText,
        mime_type: file.type,
      }, { status: 201 });
    } else {
      // JSON payload with image URL
      const body = await req.json();
      const { url, alt_text, mime_type } = body;

      if (!url) {
        return createErrorEnvelope('VALIDATION_ERROR', 'Image URL is required.', {
          url: 'URL cannot be empty',
        });
      }

      await db.insert(media).values({
        id: mediaId,
        url,
        alt_text: alt_text || 'Artisanal Media',
        mime_type: mime_type || 'image/jpeg',
        size_bytes: 120000,
      });

      return NextResponse.json({
        id: mediaId,
        url,
        alt_text: alt_text || 'Artisanal Media',
        mime_type: mime_type || 'image/jpeg',
      }, { status: 201 });
    }
  } catch (error: any) {
    return createErrorEnvelope('INTERNAL_ERROR', error.message, {}, 500);
  }
}

