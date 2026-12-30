export interface Variant {
  id: string;
  sku: string;
  attributes: Record<string, string>;
  priceOverride: string | null;
  available: boolean;
  stockQty: number | null;
}

export const isPurchasable = (v: Pick<Variant, 'available' | 'stockQty'>) => v.available && (v.stockQty === null || v.stockQty > 0);

/** Attribute names in first-seen order, each with its distinct values. */
export function variantOptions(variants: Variant[]): { name: string; values: string[] }[] {
  const out: { name: string; values: string[] }[] = [];
  for (const v of variants)
    for (const [name, value] of Object.entries(v.attributes)) {
      let o = out.find((x) => x.name === name);
      if (!o) out.push((o = { name, values: [] }));
      if (!o.values.includes(value)) o.values.push(value);
    }
  return out;
}

export function findVariant(variants: Variant[], choice: Record<string, string>): Variant | null {
  return variants.find((v) => Object.entries(v.attributes).every(([k, val]) => choice[k] === val)) || null;
}

/** A value can be picked if some purchasable variant has it alongside the other choices made so far. */
export function canChoose(variants: Variant[], choice: Record<string, string>, name: string, value: string): boolean {
  return variants.some(
    (v) => isPurchasable(v) && v.attributes[name] === value && Object.entries(choice).every(([k, val]) => k === name || v.attributes[k] === val)
  );
}

export function canAddToCart(product: { availability: boolean; variants: Variant[] }, chosen: Variant | null): boolean {
  if (!product.availability) return false;
  if (product.variants.length === 0) return true;
  return !!chosen && isPurchasable(chosen);
}
