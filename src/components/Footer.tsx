import React from 'react';
import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="w-full bg-white dark:bg-[#070B14] border-t border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-400 mt-20 transition-colors duration-700">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          {/* Brand Col */}
          <div className="space-y-3 md:col-span-1">
            <div className="flex items-center space-x-2.5">
              <div className="w-6 h-6 rounded-full bg-black dark:bg-white flex items-center justify-center">
                <div className="w-2 h-2 rounded-[1px] bg-white dark:bg-black transform rotate-45" />
              </div>
              <span className="font-sans font-bold tracking-wider text-sm text-black dark:text-white">
                WEAVERS NATION
              </span>
            </div>
            <p className="text-xs leading-relaxed text-gray-500 dark:text-gray-400 font-light">
              Online marketplace for authentic handwoven silk, pashmina, and brocade textiles directly from certified artisan communities.
            </p>
          </div>

          {/* Shop */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-black dark:text-white">
              Shop
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/products" className="hover:text-[#00A8FF] transition-colors">
                  All Products
                </Link>
              </li>
              <li>
                <Link href="/products?category=banarasi-brocades" className="hover:text-[#00A8FF] transition-colors">
                  Banarasi Brocades
                </Link>
              </li>
              <li>
                <Link href="/products?category=pashmina-cashmere-shawls" className="hover:text-[#00A8FF] transition-colors">
                  Pashmina Shawls
                </Link>
              </li>
              <li>
                <Link href="/products?category=kanjeevaram-silks" className="hover:text-[#00A8FF] transition-colors">
                  Kanjeevaram Silks
                </Link>
              </li>
              <li>
                <Link href="/products?category=jamdani-muslin" className="hover:text-[#00A8FF] transition-colors">
                  Jamdani Muslin
                </Link>
              </li>
            </ul>
          </div>

          {/* Platform */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-black dark:text-white">
              Platform
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/weavers" className="hover:text-[#00A8FF] transition-colors">
                  Weavers Directory
                </Link>
              </li>
              <li>
                <Link href="/designers" className="hover:text-[#00A8FF] transition-colors">
                  Designers Directory
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-[#00A8FF] transition-colors">
                  Shopping Bag
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-[#00A8FF] transition-colors">
                  Admin Dashboard
                </Link>
              </li>
            </ul>
          </div>

          {/* Authenticity */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-black dark:text-white">
              Guarantee
            </h4>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed font-light">
              Every garment sold includes a digital certificate of origin ensuring authentic handloom craftsmanship.
            </p>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-gray-100 dark:border-white/10 flex flex-col sm:flex-row justify-between items-center text-xs text-gray-400 space-y-3 sm:space-y-0">
          <div>
            &copy; {new Date().getFullYear()} Weavers Nation. All rights reserved.
          </div>
          <div className="flex space-x-6 text-xs text-gray-500 dark:text-gray-400">
            <Link href="/products" className="hover:text-black dark:hover:text-white transition-colors">
              Storefront
            </Link>
            <Link href="/admin" className="hover:text-black dark:hover:text-white transition-colors">
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
