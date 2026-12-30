'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, X, ArrowRight, Sparkles } from 'lucide-react';

interface SearchResult {
  products: Array<{ id: string; name: string; slug: string; price: string; craft: string }>;
  weavers: Array<{ id: string; name: string; slug: string; primary_craft: string; location: string }>;
}

export default function SearchModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult>({ products: [], weavers: [] });
  const [loading, setLoading] = useState(false);

  // Keyboard shortcut Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
        else setQuery('');
      } else if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Query search
  useEffect(() => {
    if (!query.trim()) {
      setResults({ products: [], weavers: [] });
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const [prodRes, weaverRes] = await Promise.all([
          fetch(`/api/v1/products?query=${encodeURIComponent(query)}&pageSize=5`),
          fetch(`/api/v1/weavers?query=${encodeURIComponent(query)}`),
        ]);

        const prodData = prodRes.ok ? await prodRes.json() : { products: [] };
        const weaverData = weaverRes.ok ? await weaverRes.json() : [];

        setResults({
          products: prodData.products || [],
          weavers: Array.isArray(weaverData) ? weaverData.slice(0, 4) : [],
        });
      } catch (e) {
        console.error('Search query failed:', e);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/80 backdrop-blur-md transition-opacity">
      <div className="relative w-full max-w-2xl bg-[#0a0a0a] border border-[#333333] rounded-none shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header / Input */}
        <div className="flex items-center px-4 py-3.5 border-b border-[#222222]">
          <Search className="w-5 h-5 text-[#A3A3A3] mr-3 shrink-0" />
          <input
            type="text"
            placeholder="Search master weavers, heirlooms, crafts, or regions..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            className="w-full bg-transparent text-white placeholder-[#666666] text-base focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 text-[#A3A3A3] hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={onClose}
            className="ml-3 px-2 py-1 text-xs text-[#A3A3A3] border border-[#333333] hover:text-white hover:border-[#666666]"
          >
            ESC
          </button>
        </div>

        {/* Results Body */}
        <div className="max-h-[60vh] overflow-y-auto p-4 space-y-6">
          {loading && (
            <div className="flex items-center justify-center py-8 text-[#A3A3A3] text-sm">
              <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin mr-2" />
              Searching archival weaves...
            </div>
          )}

          {!loading && !query && (
            <div className="py-8 text-center text-[#A3A3A3] text-sm">
              <Sparkles className="w-6 h-6 mx-auto mb-2 text-[#666666]" />
              Type a craft tradition (e.g. <span className="text-white">Kadwa</span>, <span className="text-white">Pashmina</span>, <span className="text-white">Korvai</span>) or master weaver name.
            </div>
          )}

          {!loading && query && results.products.length === 0 && results.weavers.length === 0 && (
            <div className="py-8 text-center text-[#A3A3A3] text-sm">
              No results found for &ldquo;{query}&rdquo;.
            </div>
          )}

          {/* Products */}
          {results.products.length > 0 && (
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-[#A3A3A3] mb-3">
                Products ({results.products.length})
              </div>
              <div className="space-y-1">
                {results.products.map((p) => (
                  <Link
                    key={p.id}
                    href={`/products/${p.slug}`}
                    onClick={onClose}
                    className="flex items-center justify-between p-3 border border-transparent hover:border-[#333333] hover:bg-[#111111] transition-all group"
                  >
                    <div>
                      <div className="text-sm font-medium text-white group-hover:translate-x-1 transition-transform">
                        {p.name}
                      </div>
                      <div className="text-xs text-[#A3A3A3]">{p.craft}</div>
                    </div>
                    <div className="flex items-center text-sm font-mono text-white">
                      <span>${Number(p.price).toLocaleString()}</span>
                      <ArrowRight className="w-4 h-4 ml-2 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Weavers */}
          {results.weavers.length > 0 && (
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-[#A3A3A3] mb-3">
                Master Weavers ({results.weavers.length})
              </div>
              <div className="space-y-1">
                {results.weavers.map((w) => (
                  <Link
                    key={w.id}
                    href={`/weavers/${w.slug}`}
                    onClick={onClose}
                    className="flex items-center justify-between p-3 border border-transparent hover:border-[#333333] hover:bg-[#111111] transition-all group"
                  >
                    <div>
                      <div className="text-sm font-medium text-white group-hover:translate-x-1 transition-transform">
                        {w.name}
                      </div>
                      <div className="text-xs text-[#A3A3A3]">
                        {w.primary_craft} &bull; {w.location}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#A3A3A3] group-hover:text-white transition-colors" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-[#222222] bg-[#050505] flex items-center justify-between text-xs text-[#666666]">
          <span>Tip: Press ESC to close</span>
          <Link
            href="/products"
            onClick={onClose}
            className="hover:text-white transition-colors"
          >
            Explore all products &rarr;
          </Link>
        </div>
      </div>
    </div>
  );
}

