'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { motion } from 'framer-motion';
import { Home, Languages, Search, Shirt, ShoppingBag, Sparkles, Users } from 'lucide-react';
import { LANGS, LANG_COOKIE, type Key } from '@/i18n/dict';
import { useLang } from '@/i18n/client';
import { ThemeButton } from '@/components/ui/Theme';
import { Logo } from '@/components/ui/Logo';
import { useCart } from './Cart';
import { SearchSheet } from './Search';

const LINKS: [string, Key, typeof Home][] = [['/', 'home', Home], ['/products', 'shop', Shirt], ['/weavers', 'weavers', Users], ['/designers', 'designers', Sparkles]];
const on = (path: string, href: string) => (href === '/' ? path === '/' : path.startsWith(href));

function LangSwitch() {
  const { lang, t } = useLang();
  const router = useRouter();
  const [busy, start] = useTransition();
  return (
    <label className={`relative inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-2 font-semibold hover:bg-navy-tint sm:px-3 ${busy ? 'opacity-60' : ''}`}>
      <Languages size={20} strokeWidth={2} aria-hidden="true" />
      <span aria-hidden="true">{LANGS.find((l) => l.code === lang)!.short}</span>
      <select aria-label={t('language')} value={lang} className="absolute inset-0 cursor-pointer bg-card text-body opacity-0"
        onChange={(e) => { document.cookie = `${LANG_COOKIE}=${e.target.value};path=/;max-age=31536000;samesite=lax`; start(() => router.refresh()); }}>
        {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
      </select>
    </label>
  );
}

function Count({ n }: { n: number }) {
  return n > 0 ? <motion.span key={n} initial={{ scale: 1.5 }} animate={{ scale: 1 }} data-testid="cart-count" className="tnum absolute -right-0.5 -top-0.5 grid h-[21px] min-w-[21px] place-items-center rounded-full bg-saffron px-1 text-[13px] font-bold leading-none text-ink">{n}</motion.span> : null;
}

export function Nav() {
  const { t } = useLang();
  const path = usePathname();
  const cart = useCart();
  const [search, setSearch] = useState(false);
  const [hot, setHot] = useState<string | null>(null);
  const cartLabel = `${t('cart')}, ${cart.count} ${t(cart.count === 1 ? 'piece' : 'pieces')}`;
  const glide = { duration: 0.25, ease: 'easeOut' } as const;
  return (
    <>
      <header className={`bar sticky top-0 z-40 solid text-navy`}>
        <div className="wrap flex h-[var(--head)] items-center gap-2 lg:gap-6">
          <Link href="/" aria-label={`${t('brand')}, ${t('home')}`} className="shrink-0"><Logo /></Link>
          <nav aria-label="Main" className="mx-auto hidden items-center lg:flex" onMouseLeave={() => setHot(null)}>
            {LINKS.map(([href, k]) => (
              <Link key={href} href={href} aria-current={on(path, href) ? 'page' : undefined} onMouseEnter={() => setHot(href)} className="relative grid min-h-[46px] place-items-center px-5 text-[1.06rem] font-semibold">
                {(hot ?? LINKS.find(([h]) => on(path, h))?.[0]) === href && <motion.span layoutId="nav-pill" transition={glide} className={`absolute inset-0 rounded-full bg-navy-tint`} />}
                <span className="relative">{t(k)}</span>
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center lg:ml-0 lg:gap-1">
            <button type="button" onClick={() => setSearch(true)} aria-label={t('search')} className={`grid h-12 w-10 sm:w-12 place-items-center rounded-full hover:bg-navy-tint`}><Search size={23} strokeWidth={2.2} /></button>
            <LangSwitch />
            <ThemeButton className="grid h-12 w-10 sm:w-12 place-items-center rounded-full hover:bg-navy-tint" />
            <button type="button" data-cart-button onClick={cart.open} aria-label={cartLabel} className={`relative -mr-2 grid h-12 w-12 place-items-center rounded-full hover:bg-navy-tint`}><ShoppingBag size={24} strokeWidth={2.1} /><Count n={cart.count} /></button>
          </div>
        </div>
      </header>
      {!/^\/products\/.+/.test(path) && (
        <nav aria-label="Quick" className="bar solid fixed inset-x-3 bottom-[calc(10px+env(safe-area-inset-bottom))] z-40 flex rounded-[26px] !shadow-lift lg:hidden">
          {LINKS.map(([href, k, Icon]) => {
            const a = on(path, href);
            return <Link key={href} href={href} aria-current={a ? 'page' : undefined} className={`relative flex min-h-[64px] flex-1 flex-col items-center justify-center gap-0.5 text-[13px] ${a ? 'font-bold text-ink' : 'font-medium text-navy-soft'}`}>
              {a && <motion.span layoutId="tab-pill" transition={glide} className="absolute inset-1 rounded-[22px] bg-saffron-light" />}<Icon className="relative" size={22} strokeWidth={a ? 2.4 : 1.9} /><span className="relative">{t(k)}</span></Link>;
          })}
        </nav>
      )}
      <SearchSheet open={search} onClose={() => setSearch(false)} />
    </>
  );
}
