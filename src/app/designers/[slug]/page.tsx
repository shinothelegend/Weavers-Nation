'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import ProductCard from '@/components/ProductCard';
import { ArrowLeft, MapPin, Sparkles, Compass } from 'lucide-react';

export default function DesignerDetailPage() {
  const params = useParams();
  const slug = params?.slug as string;

  const [designer, setDesigner] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDesigner() {
      try {
        const res = await fetch(`/api/v1/designers/${slug}`);
        if (res.ok) {
          setDesigner(await res.json());
        }
      } catch (e) {
        console.error('Failed to load designer detail:', e);
      } finally {
        setLoading(false);
      }
    }
    if (slug) {
      loadDesigner();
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

  if (!designer) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center bg-[#FAFCFF] text-black px-4">
        <h1 className="text-3xl font-serif mb-2">Designer Not Found</h1>
        <p className="text-sm text-gray-500 mb-6">The requested designer profile does not exist.</p>
        <Link
          href="/designers"
          className="px-6 py-3 bg-black text-white text-xs font-semibold uppercase tracking-widest rounded-full hover:bg-[#00A8FF] transition-all duration-200 active:scale-95"
        >
          Return to Designers Directory
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFCFF] text-black">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <Link
          href="/designers"
          className="inline-flex items-center space-x-2 text-xs font-medium text-gray-500 hover:text-black transition-colors px-3 py-1.5 rounded-full hover:bg-gray-100"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>BACK TO DESIGNERS</span>
        </Link>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white border border-gray-200 rounded-3xl p-6 sm:p-10 shadow-sm grid grid-cols-1 lg:grid-cols-3 gap-10 lg:gap-14">
          <div className="relative aspect-[4/5] bg-gray-50 rounded-2xl overflow-hidden border border-gray-100 shadow-inner">
            <img
              src={designer.profile_image || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80'}
              alt={designer.name}
              className="w-full h-full object-cover"
            />
            {designer.featured && (
              <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-md border border-[#BAE6FD] px-3 py-1 rounded-full text-xs font-medium text-[#0284C7] flex items-center space-x-1.5 shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-[#00A8FF]" />
                <span>FEATURED ATELIER</span>
              </div>
            )}
          </div>

          <div className="lg:col-span-2 space-y-6 flex flex-col justify-center">
            {designer.location && (
              <div className="flex items-center space-x-2 text-xs font-medium text-[#0284C7]">
                <MapPin className="w-3.5 h-3.5" />
                <span>{designer.location}</span>
              </div>
            )}

            <div>
              <h1 className="text-3xl sm:text-5xl font-serif font-normal tracking-tight text-black">
                {designer.name}
              </h1>
              {designer.specialization && (
                <div className="inline-flex items-center space-x-1.5 mt-3 px-3 py-1 bg-[#E0F2FE]/60 border border-[#BAE6FD] text-[#0369A1] text-xs font-medium rounded-full">
                  <Compass className="w-3 h-3" />
                  <span>Specialization: {designer.specialization}</span>
                </div>
              )}
            </div>

            {designer.design_philosophy && (
              <div className="space-y-1.5 bg-[#F0F9FF]/60 p-5 rounded-2xl border border-[#BAE6FD]/40">
                <span className="text-xs uppercase tracking-wider text-[#0284C7] font-semibold">
                  Design Philosophy
                </span>
                <blockquote className="text-sm italic text-gray-800 leading-relaxed font-serif">
                  &ldquo;{designer.design_philosophy}&rdquo;
                </blockquote>
              </div>
            )}

            {designer.biography && (
              <div className="space-y-2 pt-2">
                <span className="text-xs uppercase tracking-wider text-gray-400 font-semibold">
                  Background & Atelier
                </span>
                <p className="text-sm text-gray-600 leading-relaxed whitespace-pre-line font-light">
                  {designer.biography}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Collaborations */}
        <div className="pt-16 pb-12">
          <h2 className="text-2xl sm:text-4xl font-serif text-black mb-8">
            Artisanal Collaborations ({designer.products?.length || 0})
          </h2>

          {!designer.products || designer.products.length === 0 ? (
            <div className="border border-gray-200 rounded-2xl p-12 text-center text-sm text-gray-500 bg-white">
              No published garments from this designer currently in the catalog.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {designer.products.map((p: any) => (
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
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
