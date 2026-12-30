'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { ShoppingBag, ArrowUpRight, Check } from 'lucide-react';

export interface ProductCardProps {
  id: string;
  slug: string;
  name: string;
  price: string | number;
  category?: { name: string; slug: string } | null;
  craft?: string | null;
  primary_image?: string | null;
  availability: boolean;
  weaver?: { name: string; slug: string } | null;
}

// Category-matched authentic photography of real Indian handlooms
const CRAFT_FALLBACKS: Record<string, string> = {
  'banarasi-brocades': 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80',
  'pashmina-cashmere-shawls': 'https://images.unsplash.com/photo-1606760227091-3dd870d97f1d?auto=format&fit=crop&w=800&q=80',
  'kanjeevaram-silks': 'https://images.unsplash.com/photo-1549439602-43ebca2327af?auto=format&fit=crop&w=800&q=80',
  'chanderi-silks': 'https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?auto=format&fit=crop&w=800&q=80',
  'jamdani-muslin': 'https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=800&q=80',
};

const DEFAULT_REAL_IMAGE = 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80';

export default function ProductCard({
  id,
  slug,
  name,
  price,
  category,
  craft,
  primary_image,
  availability,
  weaver,
}: ProductCardProps) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);

  // Pick realistic fallback matched to the category
  const categoryFallback = (category?.slug && CRAFT_FALLBACKS[category.slug]) || DEFAULT_REAL_IMAGE;
  const initialImage = primary_image || categoryFallback;
  const [imgSrc, setImgSrc] = useState(initialImage);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!availability) return;

    addToCart({
      id,
      slug,
      name,
      price: Number(price),
      primary_image: imgSrc,
    });

    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div className="group relative bg-white dark:bg-[#141B2D] border border-black/10 dark:border-white/10 hover:border-[#00A8FF] dark:hover:border-[#00A8FF] rounded-2xl overflow-hidden shadow-[0_12px_28px_rgba(0,0,0,0.08),0_4px_10px_rgba(0,0,0,0.04)] dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)] hover:shadow-[0_24px_48px_rgba(0,0,0,0.16),0_8px_16px_rgba(0,0,0,0.06)] dark:hover:shadow-[0_24px_48px_rgba(0,168,255,0.22)] transition-all duration-300 transform hover:-translate-y-1.5 flex flex-col">
      {/* Real-life image container with smooth hover zoom */}
      <Link href={`/products/${slug}`} className="relative aspect-[3/4] w-full overflow-hidden bg-gray-100 dark:bg-gray-800 block">
        <img
          src={imgSrc}
          alt={name}
          loading="lazy"
          onError={() => setImgSrc(categoryFallback)}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />

        {/* Category Pill Tag */}
        <div className="absolute top-3 left-3 flex flex-col space-y-1.5 z-10">
          {category && (
            <span className="px-3 py-1 bg-white/95 dark:bg-[#0A0F1D]/90 backdrop-blur-md rounded-full text-[11px] font-medium tracking-wide text-black dark:text-white border border-black/10 dark:border-white/15 shadow-sm">
              {category.name}
            </span>
          )}
          {!availability && (
            <span className="px-2.5 py-0.5 bg-red-100 text-[10px] font-mono tracking-wider text-red-700 rounded-full border border-red-200">
              UNAVAILABLE
            </span>
          )}
        </div>

        {/* Hover Arrow Icon */}
        <div className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 dark:bg-[#0A0F1D]/90 backdrop-blur-md border border-black/10 dark:border-white/15 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 transform group-hover:scale-110 shadow-sm">
          <ArrowUpRight className="w-4 h-4 text-black dark:text-white" />
        </div>
      </Link>

      {/* Card Content with depth */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {weaver && (
            <span className="text-xs text-[#00A8FF] dark:text-[#38BDF8] block mb-1 font-medium">
              Woven by {weaver.name}
            </span>
          )}

          <Link href={`/products/${slug}`} className="block">
            <h3 className="text-base font-semibold text-black dark:text-white group-hover:text-[#00A8FF] transition-colors line-clamp-1">
              {name}
            </h3>
          </Link>

          {craft && (
            <p className="text-xs text-black/60 dark:text-white/60 mt-1 line-clamp-1 font-light">
              {craft}
            </p>
          )}
        </div>

        <div className="mt-5 pt-4 border-t border-black/5 dark:border-white/10 flex items-center justify-between">
          <div className="font-mono text-lg font-bold text-black dark:text-white">
            ${Number(price).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </div>

          <button
            onClick={handleQuickAdd}
            disabled={!availability}
            title={availability ? 'Add to bag' : 'Sold out'}
            className={`px-4 py-2 rounded-full text-xs font-medium uppercase tracking-wider flex items-center space-x-1.5 transition-all duration-300 hover:scale-105 active:scale-95 shadow-sm ${
              added
                ? 'bg-[#00A8FF] text-white border border-[#00A8FF]'
                : availability
                ? 'bg-black dark:bg-white text-white dark:text-black hover:bg-[#00A8FF] dark:hover:bg-[#00A8FF] dark:hover:text-white'
                : 'bg-black/10 dark:bg-white/10 text-black/40 dark:text-white/40 cursor-not-allowed'
            }`}
          >
            {added ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Added</span>
              </>
            ) : (
              <>
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
