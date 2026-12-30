import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { ApiError, route } from '@/server/http';
import { MAX_BYTES, storeUpload } from '@/server/media';

export const POST = route('admin.media.upload', async (req) => {
  await requireAdmin(req);
  if (Number(req.headers.get('content-length') || 0) > MAX_BYTES + 100_000) throw new ApiError('PAYLOAD_TOO_LARGE', 'This photo is larger than 10 MB. Please choose a smaller one.');
  if (!req.headers.get('content-type')?.includes('multipart/form-data')) throw new ApiError('UNSUPPORTED_MEDIA', 'Send the photo as a file upload.');
  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) throw new ApiError('VALIDATION_ERROR', 'Choose a photo to upload.', { file: 'Choose a photo to upload.' });
  return NextResponse.json(await storeUpload(file, String(form.get('altText') || '')), { status: 201 });
});
