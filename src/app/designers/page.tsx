'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, MapPin, Sparkles, Compass } from 'lucide-react';

export default function DesignersDirectoryPage() {
  const [designers, setDesigners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDesigners() {
      try {
        const res = await fetch('/api/v1/designers');
        if (res.ok) {
          setDesigners(await res.json());
        }
      } catch (e) {
        console.error('Failed to load designers:', e);
      } finally {
        setLoading(false);
      }
    }
    loadDesigners();
  }, []);

  return (
    <div className="min-h-screen bg-[#FAFCFF] text-black">
      {/* Header */}
      <div className="relative border-b border-[#E2E8F0] bg-gradient-to-b from-[#E0F2FE]/50 via-[#F0F9FF]/30 to-[#FAFCFF] py-16 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="max-w-[1440px] mx-auto relative z-10">
          <div className="inline-flex items-center space-x-2 px-3 py-1 bg-white border border-[#BAE6FD] text-[#0284C7] rounded-full text-xs font-medium tracking-wide shadow-xs mb-3">
            <Compass className="w-3.5 h-3.5" />
            <span>Architectural Collaborators</span>
          </div>
          <h1 className="text-4xl sm:text-6xl font-normal font-serif tracking-tight text-black mt-2">
            The Designers
          </h1>
          <p className="text-base text-gray-600 mt-3 max-w-2xl font-light leading-relaxed">
            Contemporary visionaries bridging historic pit-loom craft with modern avant-garde silhouettes and zero-waste tailoring.
          </p>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="aspect-[4/3] bg-white border border-gray-200 rounded-3xl animate-pulse shadow-xs" />
            ))}
          </div>
        ) : designers.length === 0 ? (
          <div className="border border-gray-200 rounded-2xl p-16 text-center text-sm text-gray-500 bg-white">
            No published designers currently on file.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {designers.map((d) => (
              <Link
                key={d.id}
                href={`/designers/${d.slug}`}
                className="group block bg-white border border-gray-200 rounded-3xl overflow-hidden hover:border-[#00A8FF]/60 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100">
                  <img
                    src={d.profile_image || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80'}
                    alt={d.name}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  {d.featured && (
                    <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md border border-[#BAE6FD] px-3 py-1 rounded-full text-xs font-medium text-[#0284C7] flex items-center space-x-1.5 shadow-sm">
                      <Sparkles className="w-3.5 h-3.5 text-[#00A8FF]" />
                      <span>FEATURED ATELIER</span>
                    </div>
                  )}
                </div>

                <div className="p-6">
                  {d.location && (
                    <div className="flex items-center text-xs text-[#0284C7] space-x-1 mb-2 font-medium">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{d.location}</span>
                    </div>
                  )}

                  <h3 className="text-xl font-serif text-black group-hover:text-[#00A8FF] transition-colors">
                    {d.name}
                  </h3>

                  {d.specialization && (
                    <div className="text-xs text-gray-500 mt-1 font-medium">
                      {d.specialization}
                    </div>
                  )}

                  {d.short_description && (
                    <p className="text-sm text-gray-600 mt-3 line-clamp-2 leading-relaxed font-light">
                      {d.short_description}
                    </p>
                  )}

                  <div className="mt-5 pt-4 border-t border-gray-100 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-black group-hover:text-[#00A8FF] transition-colors">
                    <span>View Portfolio</span>
                    <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
