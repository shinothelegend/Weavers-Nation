import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { T } from '@/i18n/dict';
import { withParams } from '@/lib/query';

export function Pager({ base, query, page, pageSize, total, t }: { base: string; query: URLSearchParams; page: number; pageSize: number; total: number; t: T }) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  const to = (n: number) => withParams(base, query, {}) + (n > 1 ? `${withParams(base, query, {}).includes('?') ? '&' : '?'}page=${n}` : '');
  const near = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1);
  const cls = 'inline-flex min-h-[46px] min-w-[46px] items-center justify-center gap-2 rounded-full px-4 font-bold';
  return (
    <nav aria-label="Pages" className="mt-14 flex flex-wrap items-center justify-center gap-1.5">
      {page > 1 && <Link rel="prev" href={to(page - 1)} className={`${cls} text-navy hover:bg-navy-tint`}><ArrowLeft size={18} strokeWidth={2.5} />{t('previous')}</Link>}
      {near.map((n, i) => <span key={n} className="contents">{i > 0 && n - near[i - 1] > 1 && <span className="px-1">…</span>}<Link href={to(n)} aria-current={n === page ? 'page' : undefined} className={`${cls} tnum ${n === page ? 'bg-pick text-pick-ink' : 'text-navy hover:bg-navy-tint'}`}>{n}</Link></span>)}
      {page < pages && <Link rel="next" href={to(page + 1)} className={`${cls} text-navy hover:bg-navy-tint`}>{t('next')}<ArrowRight size={18} strokeWidth={2.5} /></Link>}
    </nav>
  );
}
