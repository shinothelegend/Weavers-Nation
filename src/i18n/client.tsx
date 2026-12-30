'use client';
import { createContext, useContext, useMemo } from 'react';
import { translator, type Lang, type T } from './dict';

const Ctx = createContext<{ lang: Lang; t: T }>({ lang: 'en', t: translator('en') });
export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  const v = useMemo(() => ({ lang, t: translator(lang) }), [lang]);
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>;
}
export const useLang = () => useContext(Ctx);
