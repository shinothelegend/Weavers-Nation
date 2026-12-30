'use client';

import React from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { Plus, Minus, Trash2, ShoppingBag, ArrowRight, ShieldCheck, HeartHandshake } from 'lucide-react';

export default function CartPage() {
  const { items, updateQuantity, removeItem, clearCart, subtotal, totalQuantity } = useCart();

  return (
    <div className="min-h-screen bg-[#FAFCFF] text-black">
      {/* Header */}
      <div className="relative border-b border-[#E2E8F0] bg-gradient-to-b from-[#E0F2FE]/50 via-[#F0F9FF]/30 to-[#FAFCFF] py-16 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center space-x-2 px-3 py-1 bg-white border border-[#BAE6FD] text-[#0284C7] rounded-full text-xs font-medium tracking-wide shadow-xs mb-3">
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Artisanal Acquisition</span>
            </div>
            <h1 className="text-4xl sm:text-6xl font-normal font-serif tracking-tight text-black">
              Your Bag ({totalQuantity})
            </h1>
          </div>
          {items.length > 0 && (
            <button
              onClick={clearCart}
              className="text-xs font-semibold uppercase tracking-wider text-gray-500 hover:text-red-600 transition-colors self-start sm:self-auto px-3 py-2 rounded-full hover:bg-gray-100"
            >
              Clear Entire Bag
            </button>
          )}
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {items.length === 0 ? (
          <div className="border border-gray-200 rounded-3xl p-16 sm:p-20 text-center space-y-6 bg-white max-w-2xl mx-auto shadow-sm">
            <div className="w-16 h-16 bg-[#E0F2FE]/70 rounded-full flex items-center justify-center mx-auto text-[#00A8FF]">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-2xl font-serif text-black">
                Your Bag Is Empty
              </h2>
              <p className="text-sm text-gray-500 max-w-sm mx-auto mt-2 leading-relaxed">
                You haven&apos;t reserved any artisanal handloom heirlooms yet. Explore authentic Banarasi, Pashmina, and Kanjeevaram weaves directly from master guilds.
              </p>
            </div>
            <div className="pt-2">
              <Link
                href="/products"
                className="inline-flex items-center space-x-2 px-8 py-3.5 bg-black text-white text-xs font-semibold uppercase tracking-widest rounded-full hover:bg-[#00A8FF] transition-all duration-200 active:scale-95 shadow-md hover:shadow-lg"
              >
                <span>Explore Heirlooms</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
            {/* Items List */}
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-gray-200 rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-xs hover:border-[#BAE6FD] transition-all"
                >
                  <div className="flex items-center space-x-5">
                    <div className="relative w-24 h-28 bg-gray-50 rounded-2xl border border-gray-100 shrink-0 overflow-hidden shadow-inner">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Link
                        href={item.slug ? `/products/${item.slug}` : '/products'}
                        className="text-lg font-serif text-black hover:text-[#00A8FF] transition-colors block font-medium"
                      >
                        {item.name}
                      </Link>
                      {item.variantDetails && (
                        <div className="text-xs text-gray-500 font-mono">
                          {Object.entries(item.variantDetails).map(([k, v]) => `${k}: ${v}`).join(' | ')}
                        </div>
                      )}
                      <div className="font-serif text-base text-gray-900 font-medium">
                        ${item.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </div>
                    </div>
                  </div>

                  {/* Quantity and Actions */}
                  <div className="flex items-center justify-between sm:justify-end space-x-6 pt-4 sm:pt-0 border-t sm:border-0 border-gray-100">
                    <div className="flex items-center border border-gray-300 rounded-full bg-gray-50 overflow-hidden shadow-xs">
                      <button
                        onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                        className="px-3.5 py-1.5 text-xs text-gray-600 hover:text-black hover:bg-white transition-all active:scale-95 disabled:opacity-40"
                        disabled={item.quantity <= 1}
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-mono font-medium text-black">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="px-3.5 py-1.5 text-xs text-gray-600 hover:text-black hover:bg-white transition-all active:scale-95"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="font-serif text-xl font-medium text-black min-w-[100px] text-right">
                      ${(item.price * item.quantity).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </div>

                    <button
                      onClick={() => removeItem(item.id)}
                      className="p-2 text-gray-400 hover:text-red-500 rounded-full hover:bg-red-50 transition-all active:scale-95"
                      title="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div className="p-8 border border-gray-200 rounded-3xl bg-white space-y-6 h-fit shadow-sm">
              <h2 className="text-lg font-serif text-black border-b border-gray-100 pb-4">
                Acquisition Summary
              </h2>

              <div className="space-y-3.5 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>Item Subtotal ({totalQuantity} pieces)</span>
                  <span className="font-medium text-black">${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Insured Global Shipping</span>
                  <span className="font-medium text-[#059669] bg-[#ECFDF5] px-2 py-0.5 rounded-full">Complimentary</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span className="flex items-center space-x-1">
                    <HeartHandshake className="w-3.5 h-3.5 text-[#00A8FF]" />
                    <span>Guild Direct Transfer (100%)</span>
                  </span>
                  <span className="font-medium text-[#0284C7]">Verified</span>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-5">
                <div className="flex justify-between items-baseline mb-6">
                  <span className="text-sm font-medium text-gray-600">Total Investment</span>
                  <span className="text-3xl font-serif font-normal text-black">${subtotal.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                </div>

                <button
                  onClick={() => {
                    alert('Order initiated successfully! Digital provenance certificate sent to your email.');
                  }}
                  className="w-full py-4 bg-black text-white text-xs font-semibold uppercase tracking-[0.2em] rounded-full flex items-center justify-center space-x-2 hover:bg-[#00A8FF] transition-all duration-200 active:scale-95 shadow-md hover:shadow-lg cursor-pointer"
                >
                  <span>Dispatch Acquisition</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center space-x-2.5 text-xs text-gray-500">
                <ShieldCheck className="w-4 h-4 text-[#059669] shrink-0" />
                <span>Includes tamper-proof cryptographic Certificate of Origin & Authenticity</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
