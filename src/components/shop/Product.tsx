'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, ShoppingBag } from 'lucide-react';
import type { ProductDetailView } from '@/server/catalog';
import { canAddToCart, canChoose, findVariant, isPurchasable, variantOptions } from '@/domain/variants';
import { MAX_QTY } from '@/domain/cart';
import { formatPrice } from '@/domain/money';
import { useLang } from '@/i18n/client';
import { Photo } from '@/components/ui/Photo';
import { QtyStepper, useCart } from './Cart';

export function Gallery({ images, name }: { images: { url: string; alt: string }[]; name: string }) {
  const [at, setAt] = useState(0);
  const strip = useRef<HTMLDivElement>(null), big = useRef<HTMLDivElement>(null);
  const pick = (i: number) => { setAt(i); const s = strip.current; if (s && s.scrollWidth > s.clientWidth) s.scrollTo({ left: i * s.clientWidth, behavior: 'smooth' }); };
  const zoom = (e: React.PointerEvent) => { if (e.pointerType !== 'mouse') return; const r = big.current!.getBoundingClientRect(); big.current!.style.setProperty('--o', `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); };
  if (!images.length) return <Photo src={null} alt={name} className="aspect-[4/5] rounded-card" />;
  return (
    <div className="lg:grid lg:grid-cols-[84px_1fr] lg:gap-4">
      {/* phone: swipe */}
      <div ref={strip} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))} className="scroll-x -mx-4 snap-mandatory sm:-mx-6 lg:hidden">
        {images.map((m, i) => <Photo key={m.url} src={m.url} alt={m.alt} eager={i === 0} sizes="100vw" className="aspect-[4/5] w-full shrink-0 snap-center" style={i === 0 ? { viewTransitionName: 'piece' } as React.CSSProperties : undefined} />)}
      </div>
      <div className="mt-3 flex gap-3 lg:order-first lg:mt-0 lg:flex-col">
        {images.length > 1 && images.map((m, i) => (
          <button key={m.url} type="button" onClick={() => pick(i)} aria-label={m.alt} aria-pressed={i === at} className={`w-[68px] rounded-[10px] p-[3px] lg:w-full ${i === at ? 'shadow-[0_0_0_2.5px_rgb(var(--navy))]' : 'opacity-80 hover:opacity-100'}`}><Photo src={m.url} alt="" sizes="84px" className="aspect-[4/5] rounded-[7px]" /></button>
        ))}
      </div>
      <div ref={big} onPointerMove={zoom} className="group relative hidden cursor-zoom-in lg:block">
        <Photo key={images[at].url} src={images[at].url} alt={images[at].alt} eager sizes="620px" className="aspect-[4/5] rounded-card" style={{ viewTransitionName: 'piece' } as React.CSSProperties} imgClass="transition-transform duration-300 [transform-origin:var(--o,50%_50%)] group-hover:scale-[1.9]" />
      </div>
    </div>
  );
}

const LABEL: Record<string, Record<string, string>> = {
  finish: { en: 'Finish', hi: 'फ़िनिश', te: 'ఫినిష్' }, blouse: { en: 'Blouse', hi: 'ब्लाउज़', te: 'బ్లౌజ్' }, length: { en: 'Length', hi: 'लंबाई', te: 'పొడవు' }, size: { en: 'Size', hi: 'नाप', te: 'కొలత' }, color: { en: 'Colour', hi: 'रंग', te: 'రంగు' },
};

export function Buy({ p }: { p: ProductDetailView }) {
  const { t, lang } = useLang();
  const cart = useCart();
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [qty, setQty] = useState(1);
  const [asked, setAsked] = useState(false);
  const [done, setDone] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const options = useMemo(() => variantOptions(p.variants), [p.variants]);
  const complete = options.length > 0 && options.every((o) => choice[o.name]);
  const variant = complete ? findVariant(p.variants, choice) : null;
  const price = variant?.priceOverride ?? p.price;
  const prices = p.variants.filter(isPurchasable).map((v) => Number(v.priceOverride ?? p.price));
  const from = !variant && prices.length > 1 && Math.min(...prices) !== Math.max(...prices);
  const max = Math.min(MAX_QTY, variant?.stockQty ?? MAX_QTY);
  const already = cart.lines.find((l) => l.productId === p.id && l.variantId === (variant?.id || null))?.quantity || 0;
  useEffect(() => { setQty((q) => Math.min(q, Math.max(1, max))); }, [max]);
  useEffect(() => { if (!done) return; const id = setTimeout(() => setDone(false), 2200); return () => clearTimeout(id); }, [done]);

  const add = () => {
    if (!p.availability) return;
    if (options.length && !variant) { setAsked(true); box.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); box.current?.querySelector<HTMLElement>('input:not(:disabled)')?.focus({ preventScroll: true }); return; }
    if (!canAddToCart(p, variant)) return;
    cart.add({ productId: p.id, variantId: variant?.id || null, slug: p.slug, name: p.name, image: p.image, weaver: p.weaver?.name || null, variant: variant?.attributes || null, price: Number(price), quantity: qty });
    setDone(true); setAsked(false);
  };
  const full = already + qty > max && variant?.stockQty != null;
  const label = !p.availability ? t('soldOut') : done ? t('added') : t('addToCart');
  const button = (id: string) => (
    <button type="button" data-testid={id} onClick={add} disabled={!p.availability || full} className="btn-saffron min-h-[56px] flex-1 text-[1.1rem]">{p.availability && (done ? <Check size={21} strokeWidth={2.6} /> : <ShoppingBag size={21} strokeWidth={2.3} />)}{full ? t('notAvailable') : label}</button>
  );
  return (
    <div>
      <p className="tnum mt-4 text-[2rem] font-bold leading-none text-navy" data-testid="price">{from && <span className="mr-2 text-[1.1rem] font-semibold text-navy-soft">{t('from')}</span>}{formatPrice(from ? Math.min(...prices) : price, p.currencyCode)}</p>
      <p className={`mt-3 flex items-center gap-2 font-semibold ${p.availability ? 'text-leaf' : 'text-sindoor'}`}><span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${p.availability ? 'bg-leaf' : 'bg-sindoor'}`} />{t(p.availability ? 'inStock' : 'soldOut')}</p>
      {options.length > 0 && (
        <div ref={box} className="mt-6 space-y-5">
          {options.map((o) => (
            <fieldset key={o.name}><legend className="mb-2.5 font-bold text-navy">{LABEL[o.name]?.[lang] || o.name[0].toUpperCase() + o.name.slice(1)}</legend>
              <div className="flex flex-wrap gap-2.5">{o.values.map((v) => {
                const can = p.availability && canChoose(p.variants, choice, o.name, v), on = choice[o.name] === v;
                return <label key={v} className={`relative inline-flex min-h-[48px] items-center rounded-full px-5 font-semibold transition-colors focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-2 focus-within:outline-navy ${on ? 'bg-pick text-pick-ink' : can ? 'cursor-pointer bg-card text-navy shadow-[inset_0_0_0_1.5px_rgb(var(--edge))] hover:shadow-[inset_0_0_0_2px_rgb(var(--navy))]' : 'cursor-not-allowed bg-navy-tint text-navy-soft line-through'}`}>
                  <input type="radio" name={o.name} value={v} checked={on} disabled={!can} onChange={() => setChoice((c) => ({ ...c, [o.name]: v }))} className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-not-allowed" />{v}</label>;
              })}</div>
            </fieldset>
          ))}
          <p role="alert" className="font-semibold text-sindoor empty:hidden">{asked && !complete ? t('chooseFirst') : ''}</p>
        </div>
      )}
      <div className="mt-7 flex items-center gap-4">{p.availability && <QtyStepper value={qty} onChange={setQty} max={max} name={p.name} />}<div className="hidden flex-1 lg:flex">{button('add-to-cart')}</div></div>
      <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-4 bg-card px-4 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 shadow-bar lg:hidden">
        <Link href="/products" aria-label={t('allPieces')} className="grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full bg-navy-tint text-navy"><ArrowLeft size={21} /></Link>{button('add-to-cart-mobile')}
      </div>
    </div>
  );
}
