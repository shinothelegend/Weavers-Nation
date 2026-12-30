'use client';

import React, { useState, useEffect } from 'react';
import WeaverCard from '@/components/WeaverCard';
import { Search, Sparkles, X, Users } from 'lucide-react';

export default function WeaversDirectoryPage() {
  const [weavers, setWeavers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [craftFilter, setCraftFilter] = useState('');

  useEffect(() => {
    async function loadWeavers() {
      setLoading(true);
      const params = new URLSearchParams();
      if (query) params.set('query', query);
      if (locationFilter) params.set('location', locationFilter);
      if (craftFilter) params.set('craft', craftFilter);

      try {
        const res = await fetch(`/api/v1/weavers?${params.toString()}`);
        if (res.ok) {
          setWeavers(await res.json());
        }
      } catch (e) {
        console.error('Failed to fetch weavers:', e);
      } finally {
        setLoading(false);
      }
    }
    loadWeavers();
  }, [query, locationFilter, craftFilter]);

  const resetFilters = () => {
    setQuery('');
    setLocationFilter('');
    setCraftFilter('');
  };

  const hasFilters = Boolean(query || locationFilter || craftFilter);

  return (
    <div className="min-h-screen bg-[#FAFCFF] text-black">
      {/* Header */}
      <div className="relative border-b border-[#E2E8F0] bg-gradient-to-b from-[#E0F2FE]/50 via-[#F0F9FF]/30 to-[#FAFCFF] py-16 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="max-w-[1440px] mx-auto relative z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-white border border-[#BAE6FD] text-[#0284C7] rounded-full text-xs font-medium tracking-wide shadow-xs mb-3">
            <Users className="w-3.5 h-3.5" />
            <span>Living Cultural Custodians</span>
          </div>
          <h1 className="text-4xl sm:text-6xl font-normal font-serif tracking-tight text-black mt-2">
            The Master Weavers
          </h1>
          <p className="text-base text-gray-600 mt-3 max-w-2xl font-light leading-relaxed">
            Direct registry of verified pit-loom and frame-loom artisans preserving generational heritage techniques with uncompromised integrity.
          </p>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-4 pb-8 border-b border-gray-200">
          <div className="flex-1 min-w-[260px] relative">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-gray-400" />
            <input
              type="text"
              placeholder="Search master artisan, location, or craft tradition..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-white border border-gray-300 rounded-full text-sm text-black pl-10 pr-4 py-2.5 focus:outline-none focus:border-[#00A8FF] focus:ring-2 focus:ring-[#00A8FF]/20 placeholder-gray-400 shadow-xs transition-all"
            />
          </div>

          <div className="w-full sm:w-auto flex items-center space-x-3">
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="bg-white border border-gray-300 rounded-full text-xs font-medium text-gray-700 px-4 py-2.5 focus:outline-none focus:border-[#00A8FF] shadow-xs cursor-pointer"
            >
              <option value="">All Regions</option>
              <option value="Varanasi">Varanasi, UP</option>
              <option value="Srinagar">Srinagar, Kashmir</option>
              <option value="Kanchipuram">Kanchipuram, TN</option>
              <option value="Maheshwar">Maheshwar, MP</option>
            </select>

            <select
              value={craftFilter}
              onChange={(e) => setCraftFilter(e.target.value)}
              className="bg-white border border-gray-300 rounded-full text-xs font-medium text-gray-700 px-4 py-2.5 focus:outline-none focus:border-[#00A8FF] shadow-xs cursor-pointer"
            >
              <option value="">All Crafts</option>
              <option value="Brocade">Kadwa Brocade</option>
              <option value="Pashmina">Pashmina & Sozni</option>
              <option value="Korvai">Korvai Silk</option>
              <option value="Muslin">Jamdani Muslin</option>
            </select>

            {hasFilters && (
              <button
                onClick={resetFilters}
                className="text-xs font-medium text-gray-500 hover:text-red-600 flex items-center space-x-1 px-3 py-2 rounded-full hover:bg-gray-100 transition-all active:scale-95"
              >
                <X className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
          </div>
        </div>

        {/* Directory Grid */}
        <div className="pt-10">
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="aspect-[4/3] bg-white border border-gray-200 rounded-2xl animate-pulse shadow-xs" />
              ))}
            </div>
          ) : weavers.length === 0 ? (
            <div className="border border-gray-200 rounded-2xl p-16 text-center space-y-4 bg-white shadow-xs">
              <Sparkles className="w-8 h-8 text-[#00A8FF] mx-auto" />
              <h3 className="text-xl font-serif text-black">
                No Weavers Found
              </h3>
              <p className="text-sm text-gray-500 max-w-sm mx-auto">
                No artisans match your selected filters. Try broadening your region or craft filter.
              </p>
              <button
                onClick={resetFilters}
                className="px-6 py-2.5 bg-black text-white text-xs font-semibold uppercase tracking-wider rounded-full hover:bg-[#00A8FF] transition-all duration-200 active:scale-95 shadow-sm"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {weavers.map((w) => (
                <WeaverCard
                  key={w.id}
                  id={w.id}
                  slug={w.slug}
                  name={w.name}
                  location={w.location}
                  short_description={w.short_description}
                  craft_tradition={w.craft_tradition}
                  primary_craft={w.primary_craft}
                  profile_image={w.profile_image}
                  featured={w.featured}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
