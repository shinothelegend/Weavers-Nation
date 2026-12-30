const STEPS = [[86400 * 30, 'month'], [86400 * 7, 'week'], [86400, 'day'], [3600, 'hour'], [60, 'minute']] as const;
/** "2 hours ago", "yesterday". */
export function ago(iso: string, now = Date.now()) {
  const s = (now - Date.parse(iso)) / 1000, f = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  for (const [size, unit] of STEPS) if (s >= size) return f.format(-Math.floor(s / size), unit);
  return 'just now';
}
