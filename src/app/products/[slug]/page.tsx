'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import { ShoppingBag, Check, ShieldCheck, ArrowLeft, MapPin, Sparkles } from 'lucide-react';

export default function ProductDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;
  const { addToCart } = useCart();

  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedVariant, setSelectedVariant] = useState<any>(null);
  const [added, setAdded] = useState(false);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    async function loadProduct() {
      try {
        const res = await fetch(`/api/v1/products/${slug}`);
        if (!res.ok) {
          setProduct(null);
        } else {
          const data = await res.json();
          setProduct(data);
          if (data.variants && data.variants.length > 0) {
            setSelectedVariant(data.variants[0]);
          }
        }
      } catch (e) {
        console.error('Failed to fetch product detail:', e);
      } finally {
        setLoading(false);
      }
    }
    if (slug) loadProduct();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFCFF] text-black max-w-[1440px] mx-auto px-4 py-28">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 animate-pulse">
          <div className="aspect-[3/4] bg-white rounded-3xl border border-black/10" />
          <div className="space-y-6">
            <div className="h-10 bg-black/10 rounded-xl w-3/4" />
            <div className="h-6 bg-black/10 rounded-xl w-1/4" />
            <div className="h-32 bg-black/10 rounded-xl w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center bg-[#FAFCFF] text-black px-4 pt-24">
        <h1
          className="text-4xl font-serif italic text-black mb-2"
          style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
        >
          Artisanal Piece Not Found
        </h1>
        <p className="text-sm text-black/60 mb-6">The heirloom piece you requested may have been archived or does not exist.</p>
        <Link
          href="/products"
          className="px-8 py-3.5 rounded-full bg-black text-white text-xs font-semibold uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-md"
        >
          Return to Catalog
        </Link>
      </div>
    );
  }

  const images = product.images && product.images.length > 0
    ? product.images.map((img: any) => img.url).filter(Boolean)
    : [product.primary_image || 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1200&q=80'];

  const currentDisplayImage = images[activeImageIndex] || images[0];

  const currentPrice = selectedVariant?.price_override
    ? Number(selectedVariant.price_override)
    : Number(product.price);

  const canAddToCart = product.availability && (!product.variants?.length || selectedVariant);

  const handleAddToCart = () => {
    if (!canAddToCart) return;

    addToCart(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        price: currentPrice,
        primary_image: currentDisplayImage,
      },
      quantity,
      selectedVariant
    );

    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#FAFCFF] text-black">
      {/* Back button */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-4">
        <Link
          href="/products"
          className="inline-flex items-center space-x-2 text-xs font-mono text-black/60 hover:text-black transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>BACK TO CATALOG</span>
        </Link>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16">
          {/* LEFT: IMAGE GALLERY */}
          <div className="space-y-4">
            <div className="relative aspect-[4/5] w-full bg-white rounded-3xl border border-black/10 overflow-hidden group shadow-[0_8px_30px_rgba(0,0,0,0.06)]">
              <img
                src={currentDisplayImage}
                alt={product.name}
                className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute top-4 left-4 flex flex-col space-y-2">
                {product.category && (
                  <span className="px-3 py-1 bg-white/95 backdrop-blur-md rounded-full border border-black/10 text-xs font-medium text-black shadow-sm">
                    {product.category.name}
                  </span>
                )}
                {product.craft && (
                  <span className="px-3 py-1 bg-[#EBF6FF]/95 backdrop-blur-md rounded-full border border-[#BFE6FF] text-xs font-medium text-[#00A8FF] shadow-sm">
                    {product.craft}
                  </span>
                )}
              </div>
            </div>

            {/* Thumbnails */}
            {images.length > 1 && (
              <div className="flex space-x-3 overflow-x-auto pb-2">
                {images.map((imgUrl: string, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-20 h-24 rounded-xl border shrink-0 overflow-hidden transition-all ${
                      activeImageIndex === idx
                        ? 'border-[#00A8FF] ring-2 ring-[#00A8FF]/30 scale-105'
                        : 'border-black/10 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`${product.name} view ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: DETAILS & ACTIONS */}
          <div className="flex flex-col justify-between space-y-8">
            <div className="space-y-6">
              {/* Product SKU and Availability */}
              <div className="flex items-center justify-between text-xs font-mono text-black/60 pb-2 border-b border-black/10">
                <span>SKU: {product.sku}</span>
                <span className={`font-semibold ${product.availability ? 'text-emerald-600' : 'text-red-500'}`}>
                  {product.availability ? '● IN WORKSHOP STOCK' : '● ARCHIVED / SOLD OUT'}
                </span>
              </div>

              {/* Title & Price */}
              <div>
                <h1
                  className="text-3xl sm:text-5xl font-serif italic text-black leading-[1.05]"
                  style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
                >
                  {product.name}
                </h1>
                <div className="mt-3 font-mono text-3xl font-bold text-black flex items-baseline space-x-2">
                  <span>${currentPrice.toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
                  <span className="text-xs text-black/50 font-normal">USD</span>
                </div>
              </div>

              {/* Short Description */}
              {product.short_description && (
                <p className="text-sm text-black/70 leading-relaxed">
                  {product.short_description}
                </p>
              )}

              {/* Variants Selector */}
              {product.variants && product.variants.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-black/10">
                  <label className="text-xs font-mono uppercase tracking-widest text-[#00A8FF] font-semibold block">
                    Select Edition / Variant
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    {product.variants.map((v: any) => {
                      const isSelected = selectedVariant?.id === v.id;
                      const attrEntries = Object.entries(v.attributes_json || {});
                      const label = attrEntries.map(([_, val]) => String(val)).join(' / ');

                      return (
                        <button
                          key={v.id}
                          onClick={() => setSelectedVariant(v)}
                          className={`p-3.5 text-left rounded-xl border text-xs font-mono transition-all ${
                            isSelected
                              ? 'border-[#00A8FF] bg-[#EBF6FF] text-[#00A8FF] shadow-sm'
                              : 'border-black/10 bg-white text-black/70 hover:border-black/30'
                          }`}
                        >
                          <div className="font-semibold">{label || v.sku}</div>
                          {v.price_override && (
                            <div className="text-[11px] text-black/60 mt-0.5">
                              ${Number(v.price_override).toLocaleString()}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Add to Bag Controls */}
              <div className="pt-6 border-t border-black/10 space-y-4">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center border border-black/15 rounded-full overflow-hidden bg-white shadow-sm">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="px-4 py-3 text-sm text-black/70 hover:text-black hover:bg-black/5"
                      disabled={quantity <= 1}
                    >
                      -
                    </button>
                    <span className="px-4 text-xs font-mono font-bold text-black">{quantity}</span>
                    <button
                      onClick={() => setQuantity(quantity + 1)}
                      className="px-4 py-3 text-sm text-black/70 hover:text-black hover:bg-black/5"
                    >
                      +
                    </button>
                  </div>

                  <button
                    onClick={handleAddToCart}
                    disabled={!canAddToCart}
                    className={`flex-1 py-4 px-8 rounded-full font-medium text-xs uppercase tracking-[0.2em] flex items-center justify-center space-x-2 transition-all duration-300 shadow-md ${
                      added
                        ? 'bg-[#00A8FF] text-white hover:scale-105 active:scale-95'
                        : canAddToCart
                        ? 'bg-black text-white hover:bg-[#00A8FF] hover:scale-105 active:scale-95'
                        : 'bg-black/10 text-black/40 cursor-not-allowed'
                    }`}
                  >
                    {added ? (
                      <>
                        <Check className="w-4 h-4 mr-1" />
                        <span>ADDED TO YOUR BAG</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-4 h-4 mr-1" />
                        <span>{product.availability ? 'ACQUIRE HEIRLOOM' : 'SOLD OUT'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Full Description & Provenance */}
              {product.description && (
                <div className="pt-6 border-t border-black/10 space-y-2">
                  <h3 className="text-xs font-mono uppercase tracking-widest text-[#00A8FF] font-semibold">
                    Weave Architecture & Technique
                  </h3>
                  <p className="text-xs text-black/70 leading-relaxed whitespace-pre-line">
                    {product.description}
                  </p>
                </div>
              )}
            </div>

            {/* ASSOCIATED MASTER WEAVER CARD */}
            {product.weaver && (
              <div className="p-6 border border-black/10 rounded-2xl bg-white shadow-sm space-y-3 mt-8">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1.5 text-xs font-mono text-[#00A8FF] font-semibold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>LIVING MASTER WEAVER</span>
                  </div>
                  <Link
                    href={`/weavers/${product.weaver.slug}`}
                    className="text-xs font-medium text-black hover:text-[#00A8FF] hover:underline"
                  >
                    VIEW ARTISAN DOSSIER &rarr;
                  </Link>
                </div>

                <div className="flex items-center space-x-4">
                  {product.weaver.profile_image && (
                    <img
                      src={product.weaver.profile_image}
                      alt={product.weaver.name}
                      className="w-14 h-14 rounded-xl object-cover border border-black/10 shrink-0"
                    />
                  )}
                  <div>
                    <h4 className="text-base font-bold text-black">
                      {product.weaver.name}
                    </h4>
                    {product.weaver.location && (
                      <div className="flex items-center text-xs text-black/60 space-x-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-[#00A8FF]" />
                        <span>{product.weaver.location}</span>
                      </div>
                    )}
                    {product.weaver.craft_tradition && (
                      <p className="text-xs text-black/60 mt-1 line-clamp-1">
                        {product.weaver.craft_tradition}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
