export class ApiFail extends Error {
  constructor(message: string, public status: number, public fields: Record<string, string> = {}) { super(message); }
}
/** One place for admin requests: same error shape everywhere, and an expired session goes back to sign in. */
export async function call<R = any>(url: string, init: RequestInit & { json?: unknown } = {}): Promise<R> {
  const { json, ...rest } = init;
  let res: Response;
  try { res = await fetch(`/api/v1/admin/${url}`, { ...rest, ...(json !== undefined ? { body: JSON.stringify(json), headers: { 'content-type': 'application/json' } } : {}) }); }
  catch { throw new ApiFail('No connection. Your changes are still here; please try again.', 0); }
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiFail(res.status === 401 && url !== 'login' ? 'Your session has ended. Sign in again in a new tab, then come back and save.' : body?.error?.message || 'Something went wrong. Please try again.', res.status, body?.error?.fields);
  return body as R;
}
