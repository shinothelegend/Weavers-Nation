import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { ZodError } from 'zod';
import { zodFields, type FieldErrors } from '@/domain/validation';

const HTTP = {
  VALIDATION_ERROR: 400, UNAUTHENTICATED: 401, FORBIDDEN: 403, NOT_FOUND: 404, CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413, UNSUPPORTED_MEDIA: 415, RATE_LIMITED: 429, INTERNAL_ERROR: 500,
} as const;
export type ErrorCode = keyof typeof HTTP;

export class ApiError extends Error {
  constructor(public code: ErrorCode, message: string, public fields?: FieldErrors) {
    super(message);
  }
}
export const notFound = (what: string) => new ApiError('NOT_FOUND', `${what} not found.`);

export function log(severity: 'info' | 'error', operation: string, data: Record<string, unknown> = {}) {
  console[severity === 'error' ? 'error' : 'log'](JSON.stringify({ timestamp: new Date().toISOString(), severity, operation, ...data }));
}

type Handler<P> = (req: Request, ctx: { params: P }) => Promise<unknown>;

/** Every API route goes through here: one JSON shape, one error envelope, one log format. */
export function route<P = Record<string, string>>(operation: string, fn: Handler<P>) {
  return async (req: Request, ctx: { params: P }) => {
    const requestId = `req_${randomUUID().slice(0, 12)}`;
    try {
      const out = await fn(req, ctx);
      return out instanceof Response ? out : NextResponse.json(out ?? { ok: true }, { headers: { 'x-request-id': requestId } });
    } catch (e) {
      const err = toApiError(e);
      if (err.code === 'INTERNAL_ERROR') log('error', operation, { requestId, error: e instanceof Error ? e.stack : String(e) });
      return NextResponse.json(
        { error: { code: err.code, message: err.message, ...(err.fields ? { fields: err.fields } : {}), requestId } },
        { status: HTTP[err.code], headers: { 'x-request-id': requestId } }
      );
    }
  };
}

function toApiError(e: unknown): ApiError {
  if (e instanceof ApiError) return e;
  if (e instanceof ZodError) return new ApiError('VALIDATION_ERROR', 'Some details need fixing.', zodFields(e));
  if (e instanceof SyntaxError) return new ApiError('VALIDATION_ERROR', 'The request was not valid JSON.');
  const pg = e as { code?: string; constraint?: string; detail?: string };
  if (pg?.code === '23505') {
    const c = `${pg.constraint} ${pg.detail}`;
    const [field, msg] = /sku/.test(c) ? ['sku', 'This SKU is already in use.'] : /name/.test(c) ? ['name', 'This name is already in use.'] : ['slug', 'This web address is already in use.'];
    return new ApiError('CONFLICT', msg, { [field]: msg });
  }
  if (pg?.code === '23503') return new ApiError('VALIDATION_ERROR', 'A linked record does not exist.');
  return new ApiError('INTERNAL_ERROR', 'Something went wrong on our side. Please try again.');
}
