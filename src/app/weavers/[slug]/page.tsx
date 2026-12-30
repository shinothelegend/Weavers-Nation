'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import ProductCard from '@/components/ProductCard';
import { ArrowLeft, MapPin, Sparkles, Feather } from 'lucide-react';

export default function WeaverDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;

  const [weaver, setWeaver] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadWeaver() {
      try {
        const res = await fetch(`/api/v1/weavers/${slug}`);
        if (res.ok) {
          setWeaver(await res.json());
        }
      } catch (e) {
        console.error('Failed to load weaver dossier:', e);
      } finally {
        setLoading(false);
      }
    }
    if (slug) {
      loadWeaver();
    }
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFCFF] text-black max-w-[1440px] mx-auto px-4 py-16 animate-pulse space-y-8">
        <div className="h-72 bg-white border border-gray-200 rounded-3xl shadow-xs" />
        <div className="h-12 bg-white rounded-xl w-1/3" />
      </div>
    );
  }

  if (!weaver) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center bg-[#FAFCFF] text-black px-4">
        <h1 className="text-3xl font-serif mb-2">Artisan Profile Not Found</h1>
        <p className="text-sm text-gray-500 mb-6">This master artisan record may be in draft mode or unavailable.</p>
        <Link
          href="/weavers"
          className="px-6 py-3 bg-black text-white text-xs font-semibold uppercase tracking-widest rounded-full hover:bg-[#00A8FF] transition-all duration-200 active:scale-95"
        >
          Return to Weavers Directory
        </Link>
      </div>
    );
  }

  const profileImg = weaver.profile_image || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80';

  return (
    <div className="min-h-screen bg-[#FAFCFF] text-black">
      {/* Back link */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <Link
          href="/weavers"
          className="inline-flex items-center space-x-2 text-xs font-medium text-gray-500 hover:text-black transition-colors px-3 py-1.5 rounded-full hover:bg-gray-100"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>BACK TO WEAVER DIRECTORY</span>
        </Link>
      </div>

      {/* Weaver Dossier Profile */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-10 shadow-sm grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-14">
          {/* Profile Photo */}
          <div className="relative aspect-[4/5] bg-gray-50 rounded-2xl overflow-hidden border border-gray-100 shadow-inner">
            <img
              src={profileImg}
              alt={weaver.name}
              className="w-full h-full object-cover"
            />
            {weaver.featured && (
              <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md border border-[#BAE6FD] px-3 py-1 rounded-full text-xs font-medium text-[#0284C7] flex items-center space-x-1.5 shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-[#00A8FF]" />
                <span>CERTIFIED GUILD MASTER</span>
              </div>
            )}
          </div>

          {/* Dossier Content */}
          <div className="lg:col-span-2 space-y-6 flex flex-col justify-center">
            {weaver.location && (
              <div className="flex items-center space-x-2 text-xs font-medium text-[#0284C7]">
                <MapPin className="w-3.5 h-3.5" />
                <span>{weaver.location}</span>
              </div>
            )}

            <div>
              <h1 className="text-3xl sm:text-5xl font-serif font-normal tracking-tight text-black">
                {weaver.name}
              </h1>
              {weaver.primary_craft && (
                <div className="inline-flex items-center space-x-1.5 mt-3 px-3 py-1 bg-[#E0F2FE]/60 border border-[#BAE6FD] text-[#0369A1] text-xs font-medium rounded-full">
                  <Feather className="w-3 h-3" />
                  <span>Primary Craft: {weaver.primary_craft}</span>
                </div>
              )}
            </div>

            {weaver.craft_tradition && (
              <div className="space-y-1.5 bg-[#F0F9FF]/60 p-5 rounded-2xl border border-[#BAE6FD]/40">
                <span className="text-xs uppercase tracking-wider text-[#0284C7] font-semibold">
                  Tradition & Loom Technique
                </span>
                <p className="text-sm text-gray-800 leading-relaxed font-normal">
                  {weaver.craft_tradition}
                </p>
              </div>
            )}

            {weaver.biography && (
              <div className="space-y-2 pt-2">
                <span className="text-xs uppercase tracking-wider text-gray-400 font-semibold">
                  Artisan Biography & Lineage
                </span>
                <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line font-light">
                  {weaver.biography}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Master's Published Heirlooms */}
        <div className="pt-16 pb-12">
          <div className="flex items-end justify-between mb-8">
            <div>
              <span className="text-xs uppercase tracking-widest text-gray-400 font-medium">
                Direct Loom Output
              </span>
              <h2 className="text-2xl sm:text-4xl font-serif text-black mt-1">
                Authentic Pieces by {weaver.name} ({weaver.products?.length || 0})
              </h2>
            </div>
          </div>

          {!weaver.products || weaver.products.length === 0 ? (
            <div className="border border-gray-200 rounded-2xl p-12 text-center text-sm text-gray-500 bg-white">
              All commissioned pieces by this master weaver are currently archived in private collections.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {weaver.products.map((p: any) => (
                <ProductCard
                  key={p.id}
                  id={p.id}
                  slug={p.slug}
                  name={p.name}
                  price={p.price}
                  category={p.category}
                  craft={p.craft}
                  primary_image={p.primary_image}
                  weaver={{ name: weaver.name, slug: weaver.slug }}
                  availability={p.availability}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
