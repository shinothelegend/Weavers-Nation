'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { formatPrice } from '@/domain/money';
import { isPurchasable, type Variant } from '@/domain/variants';
import { useLang } from '@/i18n/client';
import { CartEmpty, Lines, useCart } from './Cart';

export function CartPage() {
  const { t } = useLang();
  const cart = useCart();
  const [sold, setSold] = useState<Record<string, boolean>>({});
  const slugs = [...new Set(cart.lines.map((l) => l.slug))].sort().join(',');

  // The cart is a saved copy, so check each piece is still for sale when the page opens.
  useEffect(() => {
    if (!slugs) return;
    let on = true;
    Promise.all(slugs.split(',').map(async (s) => {
      const r = await fetch(`/api/v1/products/${s}`);
      return [s, r.ok ? await r.json() : r.status === 404 ? null : undefined] as const;
    })).then((all) => {
      if (!on) return;
      const by = new Map(all), out: Record<string, boolean> = {};
      for (const l of cart.lines) { const p = by.get(l.slug); if (p === undefined) continue; const v = p?.variants.find((x: Variant) => x.id === l.variantId); out[l.key] = !p || !p.availability || (!!l.variantId && (!v || !isPurchasable(v))); }
      setSold(out);
    }).catch(() => {});
    return () => { on = false; };
  }, [slugs]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="wrap pt-8 sm:pt-12">
      <h1 className="h-page">{t('yourCart')}</h1>
      {!cart.ready ? <div className="min-h-[50vh]" /> : cart.lines.length === 0 ? <CartEmpty /> : (
        <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_380px] lg:gap-16">
          <ul className="divide-y divide-line border-y border-line"><Lines large sold={sold} /></ul>
          <aside className="self-start overflow-hidden rounded-card bg-khadi lg:sticky lg:top-[108px]">
            <div className="p-6">
              <p className="flex items-baseline justify-between"><span className="text-[1.15rem] font-bold text-navy">{t('subtotal')}</span><span data-testid="subtotal" className="tnum text-[1.9rem] font-bold">{formatPrice(cart.total)}</span></p>
              <p className="mt-4">{t('noCheckout')}</p>
              <Link href="/products" className="btn-navy mt-6 w-full">{t('keepShopping')}</Link>
            </div>
            <div className="border-temple" aria-hidden="true" />
          </aside>
        </div>
      )}
    </div>
  );
}
