'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Moon, Sun } from 'lucide-react';
import { useLang } from '@/i18n/client';
import { THEME_COOKIE, type Theme } from '@/lib/theme';

const Ctx = createContext<{ theme: Theme; toggle: () => void }>({ theme: 'light', toggle: () => {} });
export const useTheme = () => useContext(Ctx);

export function ThemeProvider({ chosen, children }: { chosen?: Theme; children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(chosen ?? 'light');
  const [picked, setPicked] = useState(!!chosen);
  const show = (t: Theme) => { document.documentElement.dataset.theme = t; setTheme(t); };

  // Until someone chooses, follow the device.
  useEffect(() => {
    if (picked) return;
    const q = matchMedia('(prefers-color-scheme: dark)');
    const sync = () => show(q.matches ? 'dark' : 'light');
    sync(); q.addEventListener('change', sync);
    return () => q.removeEventListener('change', sync);
  }, [picked]);

  // Focus rings are for keyboards. Remember which one was used last.
  useEffect(() => {
    const root = document.documentElement;
    const point = () => { root.dataset.pointer = ''; };
    const key = (e: KeyboardEvent) => { if (!e.metaKey && !e.ctrlKey && !e.altKey) delete root.dataset.pointer; };
    addEventListener('pointerdown', point, true); addEventListener('keydown', key, true);
    return () => { removeEventListener('pointerdown', point, true); removeEventListener('keydown', key, true); };
  }, []);

  const toggle = useCallback(() => {
    const next: Theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.cookie = `${THEME_COOKIE}=${next};path=/;max-age=31536000;samesite=lax`;
    const go = () => flushSync(() => { setPicked(true); show(next); });
    const start = (document as any).startViewTransition?.bind(document);
    if (start && !matchMedia('(prefers-reduced-motion: reduce)').matches) start(go).ready.catch(() => {}); else go();
  }, []);

  return <Ctx.Provider value={{ theme, toggle }}>{children}</Ctx.Provider>;
}

/** The icon shows where the button leads. CSS picks it, so it is right before any script runs. */
export function ThemeButton({ className, label }: { className: string; label?: string }) {
  const { toggle, theme } = useTheme();
  const { t } = useLang();
  return (
    <button type="button" onClick={toggle} aria-pressed={theme === 'dark'} aria-label={t('darkMode')} title={t('darkMode')} className={className}>
      <Moon size={label ? 20 : 22} strokeWidth={2.2} className="only-light" /><Sun size={label ? 20 : 22} strokeWidth={2.2} className="only-dark" />{label}
    </button>
  );
}
