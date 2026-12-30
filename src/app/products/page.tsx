'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import ProductCard from '@/components/ProductCard';
import { Filter, SlidersHorizontal, X, Sparkles } from 'lucide-react';

interface Category {
  id: string;
  slug: string;
  name: string;
}

interface Weaver {
  id: string;
  slug: string;
  name: string;
  location: string;
}

function ProductsCatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [weavers, setWeavers] = useState<Weaver[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  // Filter states
  const [selectedCategory, setSelectedCategory] = useState<string>(searchParams.get('category') || '');
  const [selectedWeaver, setSelectedWeaver] = useState<string>(searchParams.get('weaver') || '');
  const [selectedSort, setSelectedSort] = useState<string>(searchParams.get('sort') || 'newest');
  const [availabilityOnly, setAvailabilityOnly] = useState<boolean>(searchParams.get('available') === 'true');
  const [minPrice, setMinPrice] = useState<string>(searchParams.get('minPrice') || '');
  const [maxPrice, setMaxPrice] = useState<string>(searchParams.get('maxPrice') || '');
  const [searchQuery, setSearchQuery] = useState<string>(searchParams.get('query') || '');

  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  useEffect(() => {
    async function loadMeta() {
      try {
        const [catRes, weaverRes] = await Promise.all([
          fetch('/api/v1/categories'),
          fetch('/api/v1/weavers'),
        ]);
        if (catRes.ok) setCategories(await catRes.json());
        if (weaverRes.ok) setWeavers(await weaverRes.json());
      } catch (e) {
        console.error('Failed to load filter metadata:', e);
      }
    }
    loadMeta();
  }, []);

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      const params = new URLSearchParams();
      if (searchQuery) params.set('query', searchQuery);
      if (selectedCategory) params.set('category', selectedCategory);
      if (selectedWeaver) params.set('weaver', selectedWeaver);
      if (selectedSort) params.set('sort', selectedSort);
      if (availabilityOnly) params.set('available', 'true');
      if (minPrice) params.set('minPrice', minPrice);
      if (maxPrice) params.set('maxPrice', maxPrice);
      params.set('pageSize', '24');

      try {
        const res = await fetch(`/api/v1/products?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          setProducts(data.products || []);
          setTotal(data.total || 0);
        }
      } catch (e) {
        console.error('Failed to fetch catalog products:', e);
      } finally {
        setLoading(false);
      }
    }
    fetchProducts();
  }, [selectedCategory, selectedWeaver, selectedSort, availabilityOnly, minPrice, maxPrice, searchQuery]);

  const resetFilters = () => {
    setSelectedCategory('');
    setSelectedWeaver('');
    setSelectedSort('newest');
    setAvailabilityOnly(false);
    setMinPrice('');
    setMaxPrice('');
    setSearchQuery('');
  };

  const hasActiveFilters = Boolean(
    selectedCategory || selectedWeaver || availabilityOnly || minPrice || maxPrice || searchQuery || selectedSort !== 'newest'
  );

  return (
    <div className="min-h-screen bg-[#FAFCFF] dark:bg-[#0A0F1D] text-black dark:text-white transition-colors duration-700">
      {/* Page Header */}
      <div className="border-b border-black/10 dark:border-white/10 bg-gradient-to-b from-[#EBF6FF] to-[#FAFCFF] dark:from-[#0D1527] dark:to-[#0A0F1D] pt-28 pb-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1440px] mx-auto">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-white/90 dark:bg-white/10 border border-black/10 dark:border-white/15 rounded-full mb-3 shadow-sm">
            <span className="text-xs font-mono uppercase tracking-widest text-[#00A8FF] font-semibold">
              Authentic Handloom Collection
            </span>
          </div>
          <h1
            className="text-4xl sm:text-6xl font-serif italic text-black dark:text-white mt-2 leading-tight"
            style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
          >
            Products Catalog
          </h1>
          <p className="text-base text-black/70 dark:text-white/70 mt-2 max-w-xl">
            Explore authentic handloom pieces directly from master weavers across Varanasi, Kashmir, Kanchipuram, and Maheshwar.
          </p>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Top Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-black/10 dark:border-white/10">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
              className="lg:hidden px-4 py-2 rounded-full border border-black/15 dark:border-white/20 bg-white dark:bg-[#141B2D] text-xs font-semibold uppercase tracking-wider flex items-center space-x-2 text-black dark:text-white hover:bg-black hover:text-white dark:hover:bg-white dark:hover:text-black transition-all shadow-sm"
            >
              <Filter className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>
            <span className="text-xs font-mono text-black/60 dark:text-white/60">
              Showing <span className="text-black dark:text-white font-bold font-mono">{products.length}</span> of {total} pieces
            </span>
          </div>

          <div className="flex items-center space-x-4">
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="text-xs font-mono text-black/60 dark:text-white/60 hover:text-black dark:hover:text-white flex items-center space-x-1"
              >
                <X className="w-3 h-3" />
                <span>Reset Filters</span>
              </button>
            )}

            <div className="flex items-center space-x-2">
              <span className="text-xs font-mono text-black/60 dark:text-white/60 hidden sm:inline">SORT BY:</span>
              <select
                value={selectedSort}
                onChange={(e) => setSelectedSort(e.target.value)}
                className="bg-white dark:bg-[#141B2D] border border-black/15 dark:border-white/20 text-xs font-medium text-black dark:text-white px-4 py-2 rounded-full focus:outline-none focus:border-[#00A8FF] shadow-sm"
              >
                <option value="newest">Newest Arrivals</option>
                <option value="featured">Featured First</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 pt-8">
          {/* Filter Sidebar */}
          <aside className={`lg:block ${mobileFilterOpen ? 'block' : 'hidden'} space-y-8 pr-4`}>
            {/* Search Input */}
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase tracking-widest text-[#00A8FF] font-semibold block">
                Keyword Search
              </label>
              <input
                type="text"
                placeholder="Search zari, silk, motif..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white dark:bg-[#141B2D] border border-black/15 dark:border-white/20 rounded-xl text-xs text-black dark:text-white p-3 focus:outline-none focus:border-[#00A8FF] shadow-sm"
              />
            </div>

            {/* Category Filter */}
            <div className="space-y-2.5">
              <label className="text-xs font-mono uppercase tracking-widest text-[#00A8FF] font-semibold block">
                Craft Category
              </label>
              <div className="space-y-1">
                <button
                  onClick={() => setSelectedCategory('')}
                  className={`block w-full text-left text-xs py-2 px-3 rounded-lg transition-colors ${
                    selectedCategory === ''
                      ? 'bg-[#00A8FF] text-white font-semibold'
                      : 'text-black/70 dark:text-white/70 hover:bg-black/5 dark:hover:bg-white/5 hover:text-black dark:hover:text-white'
                  }`}
                >
                  All Categories
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedCategory(c.slug)}
                    className={`block w-full text-left text-xs py-2 px-3 rounded-lg transition-colors ${
                      selectedCategory === c.slug
                        ? 'bg-[#00A8FF] text-white font-semibold'
                        : 'text-black/70 hover:bg-black/5 hover:text-black'
                    }`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Weaver Guild Filter */}
            <div className="space-y-2.5">
              <label className="text-xs font-mono uppercase tracking-widest text-[#00A8FF] font-semibold block">
                Master Weaver
              </label>
              <div className="space-y-1 max-h-48 overflow-y-auto">
                <button
                  onClick={() => setSelectedWeaver('')}
                  className={`block w-full text-left text-xs py-2 px-3 rounded-lg transition-colors ${
                    selectedWeaver === ''
                      ? 'bg-[#00A8FF] text-white font-semibold'
                      : 'text-black/70 hover:bg-black/5 hover:text-black'
                  }`}
                >
                  All Master Weavers
                </button>
                {weavers.map((w) => (
                  <button
                    key={w.id}
                    onClick={() => setSelectedWeaver(w.slug)}
                    className={`block w-full text-left text-xs py-2 px-3 rounded-lg transition-colors ${
                      selectedWeaver === w.slug
                        ? 'bg-[#00A8FF] text-white font-semibold'
                        : 'text-black/70 hover:bg-black/5 hover:text-black'
                    }`}
                  >
                    {w.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Range Filter */}
            <div className="space-y-2.5">
              <label className="text-xs font-mono uppercase tracking-widest text-[#00A8FF] font-semibold block">
                Price Range (USD)
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="w-1/2 bg-white border border-black/15 rounded-xl text-xs text-black p-2.5 focus:outline-none focus:border-[#00A8FF] font-mono shadow-sm"
                />
                <span className="text-black/40">-</span>
                <input
                  type="number"
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="w-1/2 bg-white border border-black/15 rounded-xl text-xs text-black p-2.5 focus:outline-none focus:border-[#00A8FF] font-mono shadow-sm"
                />
              </div>
            </div>

            {/* In Stock Toggle */}
            <div className="pt-2 border-t border-black/10">
              <label className="flex items-center space-x-2.5 cursor-pointer text-xs text-black/80 hover:text-black">
                <input
                  type="checkbox"
                  checked={availabilityOnly}
                  onChange={(e) => setAvailabilityOnly(e.target.checked)}
                  className="rounded border-black/20 text-[#00A8FF] focus:ring-0"
                />
                <span>Available items only</span>
              </label>
            </div>
          </aside>

          {/* Product Grid */}
          <div className="lg:col-span-3">
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="aspect-[3/4] bg-white rounded-2xl border border-black/10 animate-pulse" />
                ))}
              </div>
            ) : products.length === 0 ? (
              <div className="border border-black/10 rounded-3xl p-16 text-center space-y-4 bg-white shadow-sm">
                <SlidersHorizontal className="w-8 h-8 text-black/40 mx-auto" />
                <h3 className="text-lg font-bold text-black uppercase tracking-wider">
                  No Heirlooms Found
                </h3>
                <p className="text-xs text-black/60 max-w-sm mx-auto">
                  No products matched your exact filter combination. Try clearing filters or searching for another craft.
                </p>
                <button
                  onClick={resetFilters}
                  className="px-6 py-3 rounded-full bg-black text-white text-xs font-semibold uppercase tracking-widest hover:scale-105 active:scale-95 transition-all shadow-sm"
                >
                  Clear All Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((p) => (
                  <ProductCard
                    key={p.id}
                    id={p.id}
                    slug={p.slug}
                    name={p.name}
                    price={p.price}
                    category={p.category}
                    craft={p.craft}
                    primary_image={p.primary_image}
                    availability={p.availability}
                    weaver={p.weaver}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAFCFF] text-black p-12 text-center text-xs font-mono">
          Loading Artisanal Catalog...
        </div>
      }
    >
      <ProductsCatalogContent />
    </Suspense>
  );
}
