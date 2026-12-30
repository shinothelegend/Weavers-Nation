'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { useTheme } from '@/context/ThemeContext';
import { ArrowUpRight, Menu, X, ShoppingBag, Shield, Sun, Moon } from 'lucide-react';

export default function PillNav() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { totalQuantity, openCart } = useCart();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isNight = theme === 'night';

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 pointer-events-none p-4 sm:p-5">
        <div className="w-full max-w-[1340px] mx-auto flex items-center justify-between relative">
          
          {/* Top-Left Floating White Pill Nav */}
          <div
            className={`pointer-events-auto transition-all duration-300 flex items-center ${
              scrolled
                ? isNight
                  ? 'shadow-[0_8px_30px_rgba(0,0,0,0.5)] bg-[#111827]/90 backdrop-blur-md border-white/15'
                  : 'shadow-[0_8px_30px_rgba(0,0,0,0.12)] bg-white/95 backdrop-blur-md border-black/10'
                : isNight
                ? 'shadow-[0_4px_20px_rgba(0,0,0,0.4)] bg-[#111827] border-white/15'
                : 'shadow-[0_4px_20px_rgba(0,0,0,0.06)] bg-white border-black/10'
            } h-[44px] rounded-full px-4 sm:px-5 border`}
          >
            {/* Logo Mark */}
            <Link href="/" className="flex items-center space-x-2 mr-3 sm:mr-5 group" aria-label="Home">
              <div className={`w-5 h-5 rounded-full flex items-center justify-center transition-transform duration-300 group-hover:scale-110 ${
                isNight ? 'bg-white' : 'bg-black'
              }`}>
                <div className={`w-2 h-2 rounded-[2px] transform rotate-45 ${
                  isNight ? 'bg-black' : 'bg-white'
                }`} />
              </div>
              <span className={`font-sans font-bold text-xs tracking-wider uppercase hidden sm:inline-block ${
                isNight ? 'text-white' : 'text-black'
              }`}>
                WEAVERS
              </span>
            </Link>

            {/* Desktop Nav Links */}
            <nav className="hidden md:flex items-center space-x-5 lg:space-x-7">
              <Link
                href="/products"
                className={`text-[15px] font-medium transition-opacity ${
                  isNight ? 'text-white hover:opacity-70' : 'text-black hover:opacity-60'
                }`}
              >
                Shop
              </Link>
              <Link
                href="/weavers"
                className={`text-[15px] font-medium transition-opacity ${
                  isNight ? 'text-white hover:opacity-70' : 'text-black hover:opacity-60'
                }`}
              >
                Weavers
              </Link>
              <Link
                href="/designers"
                className={`text-[15px] font-medium transition-opacity ${
                  isNight ? 'text-white hover:opacity-70' : 'text-black hover:opacity-60'
                }`}
              >
                Designers
              </Link>
              <button
                onClick={openCart}
                className={`text-[15px] font-medium transition-opacity flex items-center space-x-1 ${
                  isNight ? 'text-white hover:opacity-70' : 'text-black hover:opacity-60'
                }`}
              >
                <span>Bag</span>
                {totalQuantity > 0 && (
                  <span className="w-4 h-4 rounded-full bg-[#00A8FF] text-white text-[10px] font-bold flex items-center justify-center">
                    {totalQuantity}
                  </span>
                )}
              </button>
            </nav>

            {/* Mobile Hamburger toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`md:hidden p-1 transition-opacity ${
                isNight ? 'text-white hover:opacity-70' : 'text-black hover:opacity-70'
              }`}
              aria-label="Toggle Navigation Menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>

          {/* Top-Right: Sun/Moon Celestial Toggle + Bag + Admin */}
          <div className="pointer-events-auto flex items-center space-x-2">
            
            {/* Celestial Sun / Moon Day-Night Toggle */}
            <button
              onClick={toggleTheme}
              aria-label={`Switch to ${isNight ? 'day' : 'night'} mode`}
              title={`Switch to ${isNight ? 'day' : 'night'} mode (Sun sets / Moon rises)`}
              className={`relative w-[44px] h-[44px] rounded-full border shadow-[0_4px_16px_rgba(0,0,0,0.06)] flex items-center justify-center hover:scale-105 active:scale-95 transition-all duration-300 overflow-hidden ${
                isNight
                  ? 'bg-[#111827] border-white/20 text-white'
                  : 'bg-white border-black/10 text-black'
              }`}
            >
              {/* Sun icon */}
              <div className={`transition-all duration-500 transform ${
                isNight ? 'rotate-90 scale-0 opacity-0' : 'rotate-0 scale-100 opacity-100'
              }`}>
                <Sun className="w-4 h-4 text-[#F59E0B]" />
              </div>
              {/* Moon icon */}
              <div className={`absolute transition-all duration-500 transform ${
                isNight ? 'rotate-0 scale-100 opacity-100' : '-rotate-90 scale-0 opacity-0'
              }`}>
                <Moon className="w-4 h-4 text-[#60A5FA]" />
              </div>
            </button>

            {/* Bag Icon Button */}
            <button
              onClick={openCart}
              aria-label="View Bag"
              className={`relative w-[44px] h-[44px] rounded-full border shadow-[0_4px_16px_rgba(0,0,0,0.06)] flex items-center justify-center hover:scale-105 active:scale-95 transition-all duration-300 ${
                isNight
                  ? 'bg-[#111827] border-white/20 text-white'
                  : 'bg-white border-black/10 text-black'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              {totalQuantity > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#00A8FF] text-white text-[10px] font-bold flex items-center justify-center">
                  {totalQuantity}
                </span>
              )}
            </button>

            {/* Pill "Admin" */}
            <Link
              href="/admin"
              className={`group flex items-center h-[44px] px-5 sm:px-6 rounded-full text-[15px] font-medium hover:scale-[1.02] active:scale-95 shadow-[0_4px_20px_rgba(0,0,0,0.15)] transition-all duration-300 select-none ${
                isNight
                  ? 'bg-white text-black hover:bg-gray-100'
                  : 'bg-black text-white hover:bg-black/90'
              }`}
            >
              <span>Admin</span>
            </Link>

            {/* Circular Button with Arrow */}
            <Link
              href="/admin"
              aria-label="Admin link"
              className={`group w-[44px] h-[44px] rounded-full flex items-center justify-center hover:scale-105 active:scale-95 shadow-[0_4px_20px_rgba(0,0,0,0.15)] transition-all duration-300 ${
                isNight
                  ? 'bg-white text-black'
                  : 'bg-black text-white'
              }`}
            >
              <ArrowUpRight className="w-4 h-4 transform transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </div>

        {/* Mobile menu dropdown */}
        {mobileMenuOpen && (
          <div className={`pointer-events-auto md:hidden mt-3 mx-auto max-w-sm border rounded-2xl p-5 shadow-2xl animate-in fade-in slide-in-from-top-3 duration-200 ${
            isNight
              ? 'bg-[#111827] border-white/20 text-white'
              : 'bg-white border-black/10 text-black'
          }`}>
            <nav className="flex flex-col space-y-3">
              <Link
                href="/products"
                onClick={() => setMobileMenuOpen(false)}
                className="text-base font-medium hover:text-[#00A8FF] py-1"
              >
                Shop Products
              </Link>
              <Link
                href="/weavers"
                onClick={() => setMobileMenuOpen(false)}
                className="text-base font-medium hover:text-[#00A8FF] py-1"
              >
                Weavers Directory
              </Link>
              <Link
                href="/designers"
                onClick={() => setMobileMenuOpen(false)}
                className="text-base font-medium hover:text-[#00A8FF] py-1"
              >
                Designers
              </Link>
              <Link
                href="/cart"
                onClick={() => setMobileMenuOpen(false)}
                className="text-base font-medium hover:text-[#00A8FF] py-1 flex items-center justify-between"
              >
                <span>Shopping Bag</span>
                <span className="text-xs font-mono px-2 py-0.5 bg-[#00A8FF] text-white rounded-full">
                  {totalQuantity}
                </span>
              </Link>
              <div className="pt-3 border-t border-black/10 dark:border-white/10 flex justify-between items-center">
                <Link
                  href="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-xs font-mono uppercase tracking-wider font-semibold flex items-center space-x-1"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Admin Dashboard</span>
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>
    </>
  );
}
