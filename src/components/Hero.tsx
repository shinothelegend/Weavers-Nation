'use client';

import React from 'react';
import CTA from './CTA';
import { useTheme } from '@/context/ThemeContext';

export default function Hero() {
  const { theme, isTransitioning } = useTheme();
  const isNight = theme === 'night';

  return (
    <section className="relative z-10 min-h-[85vh] flex flex-col items-center justify-center text-center px-4 sm:px-6 lg:px-8 pt-24 pb-12 overflow-hidden">
      {/* Mode Shift Subtle Radiance Bloom */}
      {isTransitioning && (
        <div
          aria-hidden="true"
          className={`absolute inset-0 pointer-events-none select-none z-0 animate-celestial-bloom transition-all duration-1000 ${
            isNight
              ? 'bg-[radial-gradient(ellipse_at_center,rgba(160,210,255,0.20)_0%,rgba(10,20,40,0)_65%)]'
              : 'bg-[radial-gradient(ellipse_at_center,rgba(180,230,255,0.22)_0%,rgba(255,255,255,0)_65%)]'
          }`}
        />
      )}

      <div className="relative z-10 max-w-5xl mx-auto space-y-6 overflow-visible">

        {/* Editorial Headline: High-Contrast Editorial Serif with Handcrafted Swash Accents */}
        <h1
          className="select-none leading-[0.96] transition-colors duration-700 overflow-visible"
          style={{
            fontSize: 'clamp(48px, 8.5vw, 132px)',
          }}
        >
          {/* Line 1: Handcrafted (Serif) + Textiles, (Accent Cursive Swash in Blue Gradient) */}
          <div className="overflow-visible py-1 flex items-baseline justify-center flex-wrap gap-x-[0.28em]">
            <span
              className={`font-serif italic font-normal tracking-[-0.035em] transition-colors duration-700 animate-in fade-in slide-in-from-bottom-6 duration-700 ${
                isNight ? 'text-white' : 'text-[#08111E]'
              }`}
              style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
            >
              Handcrafted
            </span>
            <span
              className="font-display italic font-bold tracking-[-0.01em] inline-block animate-cursive-line1 bg-gradient-to-r from-[#004899] via-[#0077EE] to-[#00A8FF] dark:from-[#38BDF8] dark:via-[#7ACBFF] dark:to-[#BAE6FD] bg-clip-text text-transparent drop-shadow-[0_2px_14px_rgba(0,120,255,0.2)] dark:drop-shadow-[0_2px_18px_rgba(56,189,248,0.4)] pb-1"
              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
            >
              Textiles,
            </span>
          </div>

          {/* Line 2: Direct from (Serif) + the Loom (Accent Cursive Swash in Blue Gradient) */}
          <div className="overflow-visible py-1 flex items-baseline justify-center flex-wrap gap-x-[0.28em] -mt-1 sm:-mt-3">
            <span
              className={`font-serif italic font-normal tracking-[-0.035em] transition-colors duration-700 animate-in fade-in slide-in-from-bottom-6 duration-700 delay-150 ${
                isNight ? 'text-white' : 'text-[#08111E]'
              }`}
              style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
            >
              Direct from
            </span>
            <span
              className="font-display italic font-bold tracking-[-0.01em] inline-block animate-cursive-line2 bg-gradient-to-r from-[#004899] via-[#0077EE] to-[#00A8FF] dark:from-[#38BDF8] dark:via-[#7ACBFF] dark:to-[#BAE6FD] bg-clip-text text-transparent drop-shadow-[0_2px_14px_rgba(0,120,255,0.2)] dark:drop-shadow-[0_2px_18px_rgba(56,189,248,0.4)] pb-1"
              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
            >
              the Loom
            </span>
          </div>
        </h1>

        {/* Subtext with High Contrast */}
        <p
          className={`max-w-[640px] mx-auto text-base sm:text-lg font-normal leading-[1.55] tracking-[-0.01em] animate-in fade-in slide-in-from-bottom-4 duration-700 delay-500 fill-mode-both transition-colors duration-700 ${
            isNight ? 'text-white/85' : 'text-[#0B1528] font-medium'
          }`}
          style={{
            fontFamily: '"Instrument Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          }}
        >
          Explore authentic handwoven silk, pashmina, and brocade apparel. Every piece is crafted using traditional pit-loom and frame-loom techniques.
        </p>

        {/* CTA Buttons */}
        <div className="animate-in fade-in slide-in-from-bottom-3 duration-700 delay-700 fill-mode-both pt-2">
          <CTA />
        </div>

      </div>
    </section>
  );
}
