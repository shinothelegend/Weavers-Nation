'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { Search } from 'lucide-react';
import { useLang } from '@/i18n/client';
import { withParams } from '@/lib/query';

export function PeopleFilters({ base, selects }: { base: string; selects: { param: string; label: string; all: string; options: string[] }[] }) {
  const { t } = useLang(); const router = useRouter(); const q = useSearchParams();
  const [busy, start] = useTransition();
  const cur = q.get('query') || ''; const [term, setTerm] = useState(cur);
  const set = (c: Record<string, string | null>) => start(() => router.replace(withParams(base, q.toString(), c), { scroll: false }));
  useEffect(() => { setTerm(cur); }, [cur]);
  useEffect(() => { if (term.trim() === cur) return; const id = setTimeout(() => set({ query: term.trim() || null }), 300); return () => clearTimeout(id); }, [term]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); set({ query: term.trim() || null }); }} className="mt-7 grid gap-3 sm:grid-cols-[1.4fr_1fr_1fr]">
      <label className="relative"><span className="sr-only">{t('searchWeaver')}</span><Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-navy" /><input type="search" className="field !pl-12" maxLength={100} value={term} placeholder={t('searchWeaver')} onChange={(e) => setTerm(e.target.value)} /></label>
      {selects.map((s) => <label key={s.param}><span className="sr-only">{s.label}</span><select className="field cursor-pointer" value={q.get(s.param) || ''} onChange={(e) => set({ [s.param]: e.target.value || null })}><option value="">{s.all}</option>{s.options.map((o) => <option key={o} value={o}>{o}</option>)}</select></label>)}
      <div className="h-[3px] sm:col-span-3">{busy && <div className="thread-bar" />}</div>
    </form>
  );
}
