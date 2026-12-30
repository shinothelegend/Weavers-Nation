import { toPaise } from './money';

export interface CartLine {
  key: string;
  productId: string;
  variantId: string | null;
  slug: string;
  name: string;
  image: string | null;
  weaver: string | null;
  variant: Record<string, string> | null;
  price: number;
  quantity: number;
}

export const MAX_QTY = 20;
export const lineKey = (productId: string, variantId?: string | null) => `${productId}:${variantId || 'base'}`;
const clamp = (q: number) => Math.min(MAX_QTY, Math.max(1, Math.floor(q) || 1));

/** Same product and variant adds to the existing line instead of making a second one. */
export function addLine(lines: CartLine[], line: Omit<CartLine, 'key'>): CartLine[] {
  const key = lineKey(line.productId, line.variantId);
  const found = lines.find((l) => l.key === key);
  if (found) return lines.map((l) => (l.key === key ? { ...l, ...line, key, quantity: clamp(l.quantity + line.quantity) } : l));
  return [...lines, { ...line, key, quantity: clamp(line.quantity) }];
}

/** Going below 1 is ignored; removing a line is always a separate, deliberate action. */
export function setQuantity(lines: CartLine[], key: string, quantity: number): CartLine[] {
  if (quantity < 1) return lines;
  return lines.map((l) => (l.key === key ? { ...l, quantity: clamp(quantity) } : l));
}

export const removeLine = (lines: CartLine[], key: string) => lines.filter((l) => l.key !== key);
export const countItems = (lines: CartLine[]) => lines.reduce((n, l) => n + l.quantity, 0);
export const lineTotal = (l: Pick<CartLine, 'price' | 'quantity'>) => (toPaise(l.price) * l.quantity) / 100;
export const subtotal = (lines: CartLine[]) => lines.reduce((n, l) => n + toPaise(l.price) * l.quantity, 0) / 100;

/** Browser storage is untrusted input: keep only lines that still make sense. */
export function parseCart(raw: string | null): CartLine[] {
  try {
    const data = JSON.parse(raw || '[]');
    if (!Array.isArray(data)) return [];
    return data
      .filter((l) => l && typeof l.productId === 'string' && typeof l.name === 'string' && Number.isFinite(l.price) && l.price >= 0)
      .map((l) => ({ ...l, key: lineKey(l.productId, l.variantId), variantId: l.variantId || null, quantity: clamp(l.quantity) }));
  } catch {
    return [];
  }
}
