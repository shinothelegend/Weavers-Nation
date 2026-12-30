import React from 'react';
import Link from 'next/link';
import { MapPin, Sparkles, ArrowRight } from 'lucide-react';

export interface WeaverCardProps {
  id: string;
  slug: string;
  name: string;
  location?: string | null;
  short_description?: string | null;
  craft_tradition?: string | null;
  primary_craft?: string | null;
  profile_image?: string | null;
  featured?: boolean;
}

export default function WeaverCard({
  slug,
  name,
  location,
  short_description,
  craft_tradition,
  primary_craft,
  profile_image,
  featured,
}: WeaverCardProps) {
  const fallbackImage = 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80';
  const displayImage = profile_image || fallbackImage;

  return (
    <Link
      href={`/weavers/${slug}`}
      className="group block bg-white border border-black/10 hover:border-[#00A8FF] rounded-2xl overflow-hidden hover:shadow-[0_12px_36px_rgba(0,168,255,0.12)] transition-all duration-300"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFF6FC]">
        <img
          src={displayImage}
          alt={name}
          className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        {featured && (
          <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md border border-black/10 rounded-full px-3 py-1 text-[11px] font-mono tracking-wider text-black flex items-center space-x-1 shadow-sm">
            <Sparkles className="w-3.5 h-3.5 text-[#00A8FF]" />
            <span className="font-semibold">HERITAGE MASTER</span>
          </div>
        )}
      </div>

      <div className="p-6">
        {location && (
          <div className="flex items-center text-xs text-black/60 space-x-1 mb-1.5 font-mono">
            <MapPin className="w-3.5 h-3.5 text-[#00A8FF]" />
            <span>{location}</span>
          </div>
        )}

        <h3 className="text-lg font-bold text-black group-hover:text-[#00A8FF] transition-colors">
          {name}
        </h3>

        {primary_craft && (
          <div className="text-xs font-mono text-[#00A8FF] mt-1 font-medium">
            {primary_craft}
          </div>
        )}

        {craft_tradition && (
          <p className="text-xs text-black/70 mt-2.5 line-clamp-2 leading-relaxed">
            {craft_tradition}
          </p>
        )}

        <div className="mt-5 pt-3.5 border-t border-black/5 flex items-center justify-between text-xs font-medium text-black group-hover:text-[#00A8FF] transition-colors">
          <span>VIEW ARTISAN DOSSIER</span>
          <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
        </div>
      </div>
    </Link>
  );
}
