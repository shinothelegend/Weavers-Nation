'use client';
import Link from 'next/link';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, X } from 'lucide-react';
import { addLine, countItems, lineTotal, MAX_QTY, parseCart, removeLine, setQuantity, subtotal, type CartLine } from '@/domain/cart';
import { formatPrice } from '@/domain/money';
import { useLang } from '@/i18n/client';
import { Photo } from '@/components/ui/Photo';
import { Sheet } from '@/components/ui/Sheet';

const KEY = 'wow_cart_v1';
interface CartApi { lines: CartLine[]; ready: boolean; count: number; total: number; add: (l: Omit<CartLine, 'key'>) => void; setQty: (key: string, q: number) => void; remove: (key: string) => void; open: () => void; cats: CartCat[] }
export interface CartCat { slug: string; name: string }
const Ctx = createContext<CartApi | null>(null);
export const useCart = () => useContext(Ctx)!;

export function CartProvider({ cats, children }: { cats: CartCat[]; children: React.ReactNode }) {
  const { t } = useLang();
  const path = usePathname();
  const [lines, setLines] = useState<CartLine[]>([]);
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const read = () => { try { setLines(parseCart(localStorage.getItem(KEY))); } catch { /* storage blocked: cart lives for this visit */ } setReady(true); };
    read();
    const other = (e: StorageEvent) => { if (e.key === KEY) read(); };
    addEventListener('storage', other);
    return () => removeEventListener('storage', other);
  }, []);
  useEffect(() => { setShown(false); }, [path]);

  const change = useCallback((fn: (l: CartLine[]) => CartLine[]) => setLines((old) => {
    const next = fn(old);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* same as above */ }
    return next;
  }), []);

  const api = useMemo<CartApi>(() => ({
    cats, lines, ready, count: countItems(lines), total: subtotal(lines),
    add: (l) => { change((c) => addLine(c, l)); setShown(true); },
    setQty: (k, q) => change((c) => setQuantity(c, k, q)),
    remove: (k) => change((c) => removeLine(c, k)),
    open: () => setShown(true),
  }), [cats, lines, ready, change]);

  return (
    <Ctx.Provider value={api}>
      {children}
      <Sheet open={shown} onClose={() => setShown(false)} label={t('yourCart')}>
        <div className="flex items-center justify-between px-5 pb-3 pt-5">
          <h2 className="font-display text-[1.7rem] text-navy">{t('yourCart')}</h2>
          <button type="button" onClick={() => setShown(false)} aria-label={t('close')} className="grid h-11 w-11 place-items-center rounded-full hover:bg-navy-tint"><X size={22} /></button>
        </div>
        <div className="border-temple shrink-0" aria-hidden="true" />
        {lines.length === 0 ? <CartEmpty /> : (
          <>
            <ul className="flex-1 divide-y divide-line px-5"><Lines /></ul>
            <div className="sticky bottom-0 bg-card px-5 pb-6 pt-4 shadow-bar">
              <p className="mb-4 flex items-baseline justify-between"><span className="font-semibold">{t('subtotal')}</span><span data-testid="drawer-subtotal" className="tnum text-[1.5rem] font-bold text-navy">{formatPrice(api.total)}</span></p>
              <Link href="/cart" className="btn-navy w-full">{t('viewCart')}</Link>
            </div>
          </>
        )}
      </Sheet>
    </Ctx.Provider>
  );
}

export function CartEmpty() {
  const { t } = useLang();
  const { cats } = useCart();
  return (
    <div className="flex flex-1 flex-col text-center">
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-8">
        <div className="relative grid h-[290px] w-[250px] place-items-end justify-items-center">
          <span aria-hidden="true" className="jharokha absolute inset-0 bg-[#FFCB8F]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art/bag.webp" alt="" width={760} height={760} className="bob relative -mb-3 h-auto w-[262px] max-w-none" />
        </div>
        <p className="mt-9 font-display text-[1.8rem] leading-tight text-navy">{t('cartEmpty')}</p>
        <Link href="/products" className="btn-saffron mt-5">{t('startShopping')}</Link>
      </div>
      {cats.length > 0 && (
        <ul className="mx-auto grid w-full max-w-[460px] grid-cols-3 gap-2 px-5 pb-5">
          {cats.map((c) => (
            <li key={c.slug}><Link href={`/products?category=${c.slug}`} className="group flex h-full flex-col items-center gap-1 rounded-[18px] bg-navy-tint px-2 pb-3 pt-2 text-[.95rem] font-semibold leading-tight text-navy">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/art/cloth/${c.slug}.webp`} alt="" width={800} height={800} loading="lazy" className="h-[84px] w-full object-contain transition-transform duration-300 ease-out group-hover:-translate-y-1" />{c.name}
            </Link></li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function QtyStepper({ value, onChange, max = MAX_QTY, name }: { value: number; onChange: (n: number) => void; max?: number; name: string }) {
  const { t } = useLang();
  const b = 'grid h-11 w-11 place-items-center rounded-full text-navy hover:bg-navy-tint disabled:text-navy-soft/60 disabled:hover:bg-transparent';
  return (
    <div role="group" aria-label={`${t('quantity')}, ${name}`} className="inline-flex items-center rounded-full border border-edge">
      <button type="button" className={b} disabled={value <= 1} aria-label={`${t('quantity')} −1`} onClick={() => onChange(value - 1)}><Minus size={17} strokeWidth={2.2} /></button>
      <output aria-live="polite" className="tnum min-w-[28px] text-center font-bold">{value}</output>
      <button type="button" className={b} disabled={value >= max} aria-label={`${t('quantity')} +1`} onClick={() => onChange(value + 1)}><Plus size={17} strokeWidth={2.2} /></button>
    </div>
  );
}

export function Lines({ large = false, sold = {} }: { large?: boolean; sold?: Record<string, boolean> }) {
  const { lines, setQty, remove } = useCart();
  const { t } = useLang();
  return (
    <AnimatePresence initial={false}>
      {lines.map((l) => (
        <motion.li key={l.key} data-testid="cart-line" layout exit={{ opacity: 0, x: 60 }} transition={{ duration: 0.25 }} className="flex gap-4 py-5">
          <Link href={`/products/${l.slug}`} className="shrink-0"><Photo src={l.image} alt={l.name} sizes="140px" className={`rounded-[10px] ${large ? 'h-[140px] w-[112px] sm:h-[165px] sm:w-[132px]' : 'h-[115px] w-[92px]'}`} /></Link>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <Link href={`/products/${l.slug}`} className={`font-semibold leading-snug text-navy hover:underline ${large ? 'text-[1.15rem]' : ''}`}>{l.name}</Link>
            {l.variant && <p className="text-[.95rem] text-navy-soft">{Object.values(l.variant).join(', ')}</p>}
            <p className="tnum text-[.95rem] text-navy-soft">{formatPrice(l.price)} {t('each')}</p>
            {sold[l.key] && <p className="font-semibold text-sindoor">{t('soldOut')}</p>}
            <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-2">
              <QtyStepper value={l.quantity} onChange={(q) => setQty(l.key, q)} name={l.name} />
              <span data-testid="line-total" className="tnum text-[1.1rem] font-bold">{formatPrice(lineTotal(l))}</span>
            </div>
            <button type="button" onClick={() => remove(l.key)} aria-label={`${t('remove')}: ${l.name}`} className="-ml-2 min-h-[44px] self-start px-2 text-[.95rem] font-semibold text-sindoor underline-offset-4 hover:underline">{t('remove')}</button>
          </div>
        </motion.li>
      ))}
    </AnimatePresence>
  );
}
