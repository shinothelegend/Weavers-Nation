export type Params = Record<string, string | string[] | undefined>;

export function toQuery(p: Params) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) { const s = Array.isArray(v) ? v.join(',') : v; if (s) q.set(k, s); }
  return q;
}
/** Same page with some filters changed. Any change goes back to page 1 unless a page is given. */
export function withParams(base: string, q: URLSearchParams | string, change: Record<string, string | null | undefined>) {
  const n = new URLSearchParams(q);
  n.delete('page');
  for (const [k, v] of Object.entries(change)) v ? n.set(k, v) : n.delete(k);
  const s = n.toString().replace(/%2C/g, ',');
  return s ? `${base}?${s}` : base;
}
