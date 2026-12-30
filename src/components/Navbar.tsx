'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCart } from '@/context/CartContext';
import SearchModal from './SearchModal';
import { Search, ShoppingBag, Menu, X, Shield, Sparkles } from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();
  const { totalQuantity, openCart } = useCart();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/products', label: 'Shop' },
    { href: '/weavers', label: 'Weavers' },
    { href: '/designers', label: 'Designers' },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-black/90 backdrop-blur-md border-b border-[#222222] transition-colors">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Brand Logo */}
          <div className="flex items-center space-x-6">
            <Link
              href="/"
              className="flex items-center space-x-2.5 group"
            >
              <div className="w-7 h-7 border border-white flex items-center justify-center bg-black group-hover:bg-white transition-all duration-300">
                <div className="w-2.5 h-2.5 bg-white group-hover:bg-black transition-all duration-300" />
              </div>
              <span className="font-sans font-bold tracking-[0.22em] text-sm uppercase text-white group-hover:tracking-[0.25em] transition-all">
                WEAVERS NATION
              </span>
            </Link>

            <span className="hidden xl:inline-block text-[10px] font-mono tracking-wider px-2 py-0.5 border border-[#333333] text-[#A3A3A3]">
              HACK THE LOOM &bull; MVP
            </span>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            {navLinks.map((link) => {
              const isActive = pathname === link.href || (link.href !== '/' && pathname.startsWith(link.href));
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-xs uppercase tracking-[0.18em] transition-all duration-200 py-1 border-b-2 ${
                    isActive
                      ? 'text-white border-white'
                      : 'text-[#A3A3A3] border-transparent hover:text-white hover:border-[#666666]'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Action Utilities */}
          <div className="flex items-center space-x-4">
            {/* Search Trigger */}
            <button
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search"
              className="flex items-center space-x-2 text-xs text-[#A3A3A3] hover:text-white px-2.5 py-1.5 border border-transparent hover:border-[#333333] transition-all"
            >
              <Search className="w-4 h-4" />
              <span className="hidden sm:inline font-mono text-[11px] text-[#666666] border border-[#222222] px-1.5 py-0.5">
                &#8984;K
              </span>
            </button>

            {/* Admin Portal Link */}
            <Link
              href="/admin"
              aria-label="Admin Control Plane"
              className="hidden sm:flex items-center space-x-1.5 text-xs text-[#A3A3A3] hover:text-white px-2.5 py-1.5 border border-[#222222] hover:border-[#444444] transition-all"
            >
              <Shield className="w-3.5 h-3.5" />
              <span className="font-mono text-[11px]">ADMIN</span>
            </Link>

            {/* Cart Trigger */}
            <button
              onClick={openCart}
              aria-label="View Cart"
              className="relative p-2 text-white hover:bg-white hover:text-black border border-[#333333] transition-all duration-300 active:scale-95"
            >
              <ShoppingBag className="w-4 h-4" />
              {totalQuantity > 0 && (
                <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-white text-black text-[10px] font-bold flex items-center justify-center font-mono">
                  {totalQuantity}
                </span>
              )}
            </button>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="md:hidden p-2 text-white hover:text-[#A3A3A3] transition-colors"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-[#222222] bg-black px-6 py-6 space-y-4 animate-in slide-in-from-top-4 duration-200">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className="block text-sm uppercase tracking-widest text-[#A3A3A3] hover:text-white py-1.5"
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-4 border-t border-[#222222] flex justify-between items-center">
              <Link
                href="/admin"
                onClick={() => setIsMobileMenuOpen(false)}
                className="flex items-center space-x-2 text-xs font-mono text-[#A3A3A3] hover:text-white"
              >
                <Shield className="w-4 h-4" />
                <span>ADMIN CONTROL PLANE</span>
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Global Search Modal */}
      <SearchModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />
    </>
  );
}

