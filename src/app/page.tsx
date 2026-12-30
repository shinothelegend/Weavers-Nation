import React from 'react';
import Link from 'next/link';
import { getDb } from '@/db';
import { products, media } from '@/db/schema';
import { eq, desc } from 'drizzle-orm';
import CelestialSky from '@/components/CelestialSky';
import Hero from '@/components/Hero';
import ProductCard from '@/components/ProductCard';
import { ArrowRight, ArrowUpRight } from 'lucide-react';

export const revalidate = 0; // Dynamic server fetching from PostgreSQL

async function getPreviewProducts() {
  const db = await getDb();

  // Fetch 3 featured pieces for curated preview
  const featured = await db.query.products.findMany({
    where: eq(products.status, 'PUBLISHED'),
    orderBy: [desc(products.created_at)],
    limit: 3,
    with: {
      category: true,
      weaver: true,
      images: true,
    },
  });

  const allMedia = await db.query.media.findMany();
  const mediaMap = new Map(allMedia.map((m) => [m.id, m.url]));

  return featured.map((p) => {
    const primaryImg = p.images.find((img) => img.is_primary) || p.images[0];
    return {
      ...p,
      primary_image: primaryImg ? mediaMap.get(primaryImg.media_id) || null : null,
    };
  });
}

export default async function HomePage() {
  const previewProducts = await getPreviewProducts();

  return (
    <div className="min-h-screen bg-[#FAFCFF] dark:bg-[#0A0F1D] text-black dark:text-white transition-colors duration-700">
      {/* 1. FULL CELESTIAL HERO WITH REAL VOLUMETRIC CLOUDS & SUN/MOON TRANSITION */}
      <section className="relative w-full min-h-[90vh] flex items-center justify-center overflow-hidden">
        <CelestialSky />
        <Hero />
      </section>

      {/* 2. CURATED FEATURED PREVIEW SECTION (Catalog moved to /products) */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-[1440px] mx-auto relative z-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 pb-6 border-b border-gray-200 dark:border-white/10">
          <div>
            <h2
              className="text-3xl sm:text-4xl font-serif font-normal tracking-tight text-black dark:text-white"
              style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
            >
              Featured Pieces
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 font-light">
              Selected handwoven garments crafted on traditional pit-looms.
            </p>
          </div>

          <Link
            href="/products"
            className="group inline-flex items-center space-x-1.5 text-xs font-semibold uppercase tracking-wider text-black dark:text-white hover:text-[#00A8FF] dark:hover:text-[#38BDF8] mt-4 sm:mt-0 transition-colors"
          >
            <span>View Complete Catalog</span>
            <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        {/* 3 Curated Products with Deep Drop Shadows */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {previewProducts.map((product) => (
            <ProductCard
              key={product.id}
              id={product.id}
              slug={product.slug}
              name={product.name}
              price={product.price}
              category={product.category}
              craft={product.craft}
              primary_image={product.primary_image}
              availability={product.availability}
              weaver={product.weaver}
            />
          ))}
        </div>

        {/* Catalog Banner Action with springy hover */}
        <div className="mt-14 p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-gray-50 to-white dark:from-[#111827] dark:to-[#1E293B] border border-gray-200 dark:border-white/10 shadow-[0_12px_36px_rgba(0,0,0,0.06)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.4)] flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="text-center sm:text-left">
            <h3
              className="text-2xl sm:text-3xl font-serif text-black dark:text-white"
              style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
            >
              Looking for our complete collection?
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 font-light">
              Explore Banarasi Brocades, Kashmiri Pashminas, and Kanjeevaram Silks with search and filter controls.
            </p>
          </div>

          <Link
            href="/products"
            className="px-8 py-3.5 rounded-full bg-black dark:bg-white text-white dark:text-black font-semibold text-xs uppercase tracking-wider flex items-center space-x-2 hover:bg-[#00A8FF] dark:hover:bg-[#00A8FF] dark:hover:text-white hover:scale-105 active:scale-95 transition-all duration-300 shadow-md shrink-0"
          >
            <span>Go to Products Page</span>
            <ArrowUpRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
