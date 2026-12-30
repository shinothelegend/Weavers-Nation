'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

export default function CTA() {
  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-6">
      {/* Primary CTA */}
      <Link
        href="/products"
        className="group relative inline-flex items-center justify-center px-8 py-3.5 rounded-full bg-black dark:bg-white text-white dark:text-black text-[15px] font-medium tracking-wide shadow-[0_8px_24px_rgba(0,0,0,0.14)] dark:shadow-[0_8px_24px_rgba(255,255,255,0.14)] hover:bg-[#00A8FF] dark:hover:bg-[#00A8FF] dark:hover:text-white hover:scale-105 active:scale-95 transition-all duration-200"
      >
        <span className="relative z-10 flex items-center space-x-2">
          <span>Shop Collection</span>
          <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform duration-200" />
        </span>
      </Link>

      {/* Secondary CTA */}
      <Link
        href="/products"
        className="group inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-white dark:bg-[#141B2D] text-black dark:text-white border border-black/15 dark:border-white/20 text-[15px] font-medium tracking-wide shadow-sm hover:border-black dark:hover:border-white hover:scale-105 active:scale-95 transition-all duration-200"
      >
        <span className="flex items-center space-x-1.5">
          <span>View All Products</span>
          <ArrowUpRight className="w-4 h-4 transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform duration-200" />
        </span>
      </Link>
    </div>
  );
}
