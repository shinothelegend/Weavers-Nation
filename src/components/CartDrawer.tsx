'use client';

import React from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';

export default function CartDrawer() {
  const { isCartOpen, closeCart, items, updateQuantity, removeItem, subtotal, totalQuantity } = useCart();

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        onClick={closeCart}
        className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
        aria-hidden="true"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white border-l border-black/10 flex flex-col shadow-2xl">
          {/* Header */}
          <div className="p-6 border-b border-black/10 flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-7 h-7 rounded-full bg-[#BFE6FF] flex items-center justify-center">
                <ShoppingBag className="w-4 h-4 text-[#00A8FF]" />
              </div>
              <h2 className="text-base font-bold tracking-wide text-black uppercase">
                BAG ({totalQuantity})
              </h2>
            </div>
            <button
              onClick={closeCart}
              className="p-2 rounded-full hover:bg-black/5 text-black/60 hover:text-black transition-colors"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Item List */}
          <div className="flex-1 overflow-y-auto p-6 divide-y divide-black/5">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-16">
                <div className="w-16 h-16 rounded-full bg-[#EBF6FF] flex items-center justify-center mb-4">
                  <ShoppingBag className="w-8 h-8 text-[#00A8FF]" />
                </div>
                <h3 className="text-base font-semibold text-black mb-1">Your bag is empty</h3>
                <p className="text-xs text-black/60 max-w-xs mb-6">
                  Explore master weavers and artisanal heirlooms from across heritage regions.
                </p>
                <Link
                  href="/products"
                  onClick={closeCart}
                  className="px-6 py-3 rounded-full bg-black text-white text-xs font-semibold uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-sm"
                >
                  Discover Catalog
                </Link>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="py-4 flex space-x-4">
                  {/* Thumbnail */}
                  <div className="relative w-20 h-24 bg-[#EFF6FC] rounded-xl border border-black/10 shrink-0 overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Details */}
                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex justify-between items-start">
                        <Link
                          href={item.slug ? `/products/${item.slug}` : '/products'}
                          onClick={closeCart}
                          className="text-sm font-semibold text-black hover:text-[#00A8FF] transition-colors line-clamp-1"
                        >
                          {item.name}
                        </Link>
                        <button
                          onClick={() => removeItem(item.id)}
                          className="text-black/40 hover:text-red-600 transition-colors p-1"
                          title="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {item.variantDetails && (
                        <div className="text-xs text-black/60 mt-0.5">
                          {Object.entries(item.variantDetails).map(([k, v]) => `${k}: ${v}`).join(' | ')}
                        </div>
                      )}

                      <div className="text-sm font-mono font-bold text-black mt-1">
                        ${item.price.toLocaleString()}
                      </div>
                    </div>

                    {/* Quantity Selector */}
                    <div className="flex items-center space-x-3 mt-3">
                      <div className="flex items-center border border-black/15 rounded-full overflow-hidden">
                        <button
                          onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                          className="px-2.5 py-1 text-black/60 hover:text-black hover:bg-black/5 transition-colors disabled:opacity-30"
                          disabled={item.quantity <= 1}
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-mono font-bold text-black">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="px-2.5 py-1 text-black/60 hover:text-black hover:bg-black/5 transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer / Subtotal & Checkout */}
          {items.length > 0 && (
            <div className="p-6 border-t border-black/10 bg-[#FAFCFF] space-y-4">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-black/70">
                  <span>Subtotal</span>
                  <span className="font-mono font-bold text-black">${subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-xs text-black/50">
                  <span>Shipping & Duties</span>
                  <span>Calculated at checkout</span>
                </div>
              </div>

              <div className="border-t border-black/10 pt-4">
                <div className="flex justify-between text-base font-bold text-black mb-4">
                  <span>Total Due</span>
                  <span className="font-mono text-xl">${subtotal.toLocaleString()}</span>
                </div>

                <div className="space-y-2.5">
                  <Link
                    href="/cart"
                    onClick={closeCart}
                    className="w-full block text-center py-3 rounded-full border border-black text-black text-xs font-semibold uppercase tracking-widest hover:bg-black hover:text-white transition-all active:scale-95"
                  >
                    View Bag & Details
                  </Link>
                  <button
                    onClick={() => {
                      alert('Checkout simulated: Artisanal order dispatched to master weaver workshop!');
                    }}
                    className="w-full flex items-center justify-center space-x-2 py-3.5 rounded-full bg-[#00A8FF] text-white text-xs font-bold uppercase tracking-widest hover:bg-[#0090DC] shadow-[0_4px_16px_rgba(0,168,255,0.3)] transition-all hover:scale-[1.02] active:scale-95"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
