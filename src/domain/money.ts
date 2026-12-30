/** Prices travel as decimal strings from Postgres; maths is done in whole paise. */
export const toPaise = (v: string | number) => Math.round(Number(v) * 100);

export function formatPrice(value: string | number | null | undefined, currency = 'INR'): string {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(n);
}
