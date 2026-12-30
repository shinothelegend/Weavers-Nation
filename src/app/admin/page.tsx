'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Users,
  Palette,
  Package,
  CheckCircle,
  Plus,
  Shield,
  LogOut,
  ExternalLink,
  RefreshCw,
  AlertCircle,
  Sparkles,
  ArrowUpRight
} from 'lucide-react';

interface Metrics {
  totalWeavers: number;
  publishedWeavers: number;
  totalDesigners: number;
  totalProducts: number;
  publishedProducts: number;
  totalCategories: number;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [productsList, setProductsList] = useState<any[]>([]);
  const [weaversList, setWeaversList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [metRes, prodRes, weavRes] = await Promise.all([
        fetch('/api/v1/admin/metrics'),
        fetch('/api/v1/admin/products'),
        fetch('/api/v1/admin/weavers'),
      ]);

      if (metRes.status === 401 || prodRes.status === 401) {
        router.push('/admin/login');
        return;
      }

      if (metRes.ok) setMetrics(await metRes.json());
      if (prodRes.ok) setProductsList(await prodRes.json());
      if (weavRes.ok) setWeaversList(await weavRes.json());
    } catch (e: any) {
      setError(e.message || 'Failed to fetch dashboard telemetry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleLogout = async () => {
    await fetch('/api/v1/admin/logout', { method: 'POST' });
    router.push('/admin/login');
  };

  const publishWeaverQuick = async (id: string) => {
    try {
      const res = await fetch(`/api/v1/admin/weavers/${id}/publish`, { method: 'POST' });
      if (res.ok) {
        loadData();
      } else {
        const data = await res.json();
        alert(`Validation Error: ${data.error?.message || 'Cannot publish weaver'}`);
      }
    } catch (e: any) {
      alert(`Error: ${e.message}`);
    }
  };

  const publishProductQuick = async (id: string) => {
    try {
      const res = await fetch(`/api/v1/admin/products/${id}/publish`, { method: 'POST' });
      if (res.ok) {
        loadData();
      } else {
        const data = await res.json();
        alert(`Validation Error: ${data.error?.message || 'Cannot publish product'}`);
      }
    } catch (e: any) {
      alert(`Error: ${e.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFCFF] text-black">
      {/* Top Admin Header */}
      <div className="border-b border-black/10 bg-white/80 backdrop-blur-md sticky top-0 z-30 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-[#00A8FF] flex items-center justify-center shadow-[0_4px_16px_rgba(0,168,255,0.25)]">
              <Shield className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#00A8FF] font-semibold">
                Operations Control Plane
              </span>
              <h1
                className="text-2xl font-serif italic font-bold text-black leading-tight"
                style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
              >
                Platform Telemetry & Registry
              </h1>
            </div>
          </div>

          <div className="flex items-center space-x-3">
            <button
              onClick={loadData}
              className="p-2.5 rounded-full border border-black/10 bg-white hover:bg-[#F2F9FF] text-black/70 hover:text-black hover:scale-105 active:scale-95 transition-all shadow-sm"
              title="Refresh telemetry"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handleLogout}
              className="px-4 py-2 rounded-full border border-red-200 bg-red-50 text-xs font-semibold uppercase tracking-wider text-red-600 hover:bg-red-600 hover:text-white hover:scale-105 active:scale-95 flex items-center space-x-1.5 transition-all shadow-sm"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 8.1 VIBRANT METRICS GRID */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="p-6 bg-white rounded-2xl border border-black/10 shadow-[0_4px_20px_rgba(0,0,0,0.04)] hover:border-[#00A8FF] transition-all">
            <div className="flex items-center justify-between text-black/60 mb-2">
              <span className="text-xs font-mono uppercase tracking-wider font-semibold">Master Weavers</span>
              <div className="w-8 h-8 rounded-full bg-[#EBF6FF] flex items-center justify-center">
                <Users className="w-4 h-4 text-[#00A8FF]" />
              </div>
            </div>
            <div className="text-4xl font-mono font-bold text-black">
              {metrics ? metrics.totalWeavers : '—'}
            </div>
            <div className="text-xs text-[#00A8FF] font-medium mt-1">
              {metrics ? `${metrics.publishedWeavers} Published Guild Artisans` : ''}
            </div>
          </div>

          <div className="p-6 bg-white rounded-2xl border border-black/10 shadow-[0_4px_20px_rgba(0,0,0,0.04)] hover:border-[#00A8FF] transition-all">
            <div className="flex items-center justify-between text-black/60 mb-2">
              <span className="text-xs font-mono uppercase tracking-wider font-semibold">Collaborators</span>
              <div className="w-8 h-8 rounded-full bg-[#EBF6FF] flex items-center justify-center">
                <Palette className="w-4 h-4 text-[#00A8FF]" />
              </div>
            </div>
            <div className="text-4xl font-mono font-bold text-black">
              {metrics ? metrics.totalDesigners : '—'}
            </div>
            <div className="text-xs text-black/50 font-medium mt-1">
              Active Haute Couture Ateliers
            </div>
          </div>

          <div className="p-6 bg-white rounded-2xl border border-black/10 shadow-[0_4px_20px_rgba(0,0,0,0.04)] hover:border-[#00A8FF] transition-all">
            <div className="flex items-center justify-between text-black/60 mb-2">
              <span className="text-xs font-mono uppercase tracking-wider font-semibold">Total Inventory</span>
              <div className="w-8 h-8 rounded-full bg-[#EBF6FF] flex items-center justify-center">
                <Package className="w-4 h-4 text-[#00A8FF]" />
              </div>
            </div>
            <div className="text-4xl font-mono font-bold text-black">
              {metrics ? metrics.totalProducts : '—'}
            </div>
            <div className="text-xs text-black/50 font-medium mt-1">
              All Database Product Records
            </div>
          </div>

          <div className="p-6 bg-white rounded-2xl border border-black/10 shadow-[0_4px_20px_rgba(0,0,0,0.04)] hover:border-[#00A8FF] transition-all">
            <div className="flex items-center justify-between text-black/60 mb-2">
              <span className="text-xs font-mono uppercase tracking-wider font-semibold">Published Heirlooms</span>
              <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
              </div>
            </div>
            <div className="text-4xl font-mono font-bold text-emerald-600">
              {metrics ? metrics.publishedProducts : '—'}
            </div>
            <div className="text-xs text-emerald-600/80 font-medium mt-1">
              Live In Public Marketplace
            </div>
          </div>
        </div>

        {/* QUICK ACTIONS WITH HOVER & PRESS ANIMATIONS */}
        <div className="flex flex-wrap items-center gap-4 p-6 bg-white rounded-2xl border border-black/10 shadow-sm">
          <div className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold mr-2">
            Quick Actions:
          </div>
          <Link
            href="/admin/weavers/new"
            className="px-6 py-3 rounded-full bg-[#00A8FF] text-white font-semibold text-xs uppercase tracking-wider flex items-center space-x-1.5 shadow-[0_4px_16px_rgba(0,168,255,0.25)] hover:scale-105 active:scale-95 transition-all duration-300"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create New Weaver</span>
          </Link>
          <Link
            href="/admin/products/new"
            className="px-6 py-3 rounded-full bg-black text-white font-semibold text-xs uppercase tracking-wider flex items-center space-x-1.5 shadow-[0_4px_16px_rgba(0,0,0,0.15)] hover:scale-105 active:scale-95 transition-all duration-300"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create New Product</span>
          </Link>
          <Link
            href="/products"
            className="px-6 py-3 rounded-full border border-black/15 bg-white text-black text-xs font-semibold uppercase tracking-wider flex items-center space-x-1.5 hover:bg-black hover:text-white hover:scale-105 active:scale-95 transition-all duration-300 ml-auto shadow-sm"
          >
            <span>Preview Public Storefront</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* PRODUCT INVENTORY REGISTRY TABLE */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight text-black">
              Product Inventory Registry ({productsList.length})
            </h2>
            <Link
              href="/admin/products/new"
              className="text-xs font-medium text-[#00A8FF] hover:underline flex items-center space-x-1"
            >
              <span>+ Add Product</span>
            </Link>
          </div>

          <div className="border border-black/10 rounded-2xl bg-white overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-[#F4FAFF] border-b border-black/10 text-black/70 uppercase tracking-wider">
                  <tr>
                    <th className="p-4">Piece Name</th>
                    <th className="p-4">SKU</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Weaver</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {productsList.map((p) => (
                    <tr key={p.id} className="hover:bg-[#F9FCFF] transition-colors">
                      <td className="p-4 font-medium text-black flex items-center space-x-3">
                        {p.primary_image && (
                          <img
                            src={p.primary_image}
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover border border-black/10 shrink-0"
                          />
                        )}
                        <span className="font-sans font-semibold text-sm line-clamp-1">{p.name}</span>
                      </td>
                      <td className="p-4 text-black/60">{p.sku}</td>
                      <td className="p-4 text-black/70">{p.category?.name || '—'}</td>
                      <td className="p-4 text-black/70">{p.weaver?.name || '—'}</td>
                      <td className="p-4 text-black font-bold font-mono">${Number(p.price).toLocaleString()}</td>
                      <td className="p-4">
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider inline-block ${
                            p.status === 'PUBLISHED'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        {p.status === 'DRAFT' && (
                          <button
                            onClick={() => publishProductQuick(p.id)}
                            className="px-3 py-1.5 rounded-full bg-[#00A8FF] text-white text-[11px] font-bold uppercase tracking-wider hover:scale-105 active:scale-95 shadow-sm"
                          >
                            Publish
                          </button>
                        )}
                        {p.status === 'PUBLISHED' && (
                          <Link
                            href={`/products/${p.slug}`}
                            className="p-1.5 rounded-full hover:bg-black/5 text-black/60 hover:text-[#00A8FF] inline-flex items-center transition-colors"
                            title="View live product"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* WEAVERS GUILD REGISTRY TABLE */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold tracking-tight text-black">
              Weaver Guild Registry ({weaversList.length})
            </h2>
            <Link
              href="/admin/weavers/new"
              className="text-xs font-medium text-[#00A8FF] hover:underline flex items-center space-x-1"
            >
              <span>+ Register Weaver</span>
            </Link>
          </div>

          <div className="border border-black/10 rounded-2xl bg-white overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-[#F4FAFF] border-b border-black/10 text-black/70 uppercase tracking-wider">
                  <tr>
                    <th className="p-4">Master Artisan</th>
                    <th className="p-4">Region</th>
                    <th className="p-4">Primary Craft</th>
                    <th className="p-4">Tradition</th>
                    <th className="p-4">Status</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/5">
                  {weaversList.map((w) => (
                    <tr key={w.id} className="hover:bg-[#F9FCFF] transition-colors">
                      <td className="p-4 font-medium text-black flex items-center space-x-3">
                        {w.profile_image && (
                          <img
                            src={w.profile_image}
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover border border-black/10 shrink-0"
                          />
                        )}
                        <span className="font-sans font-semibold text-sm">{w.name}</span>
                      </td>
                      <td className="p-4 text-black/60">{w.location || '—'}</td>
                      <td className="p-4 text-black/70">{w.primary_craft || '—'}</td>
                      <td className="p-4 text-black/70">{w.craft_tradition || '—'}</td>
                      <td className="p-4">
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider inline-block ${
                            w.status === 'PUBLISHED'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {w.status}
                        </span>
                      </td>
                      <td className="p-4 text-right space-x-2">
                        {w.status === 'DRAFT' && (
                          <button
                            onClick={() => publishWeaverQuick(w.id)}
                            className="px-3 py-1.5 rounded-full bg-[#00A8FF] text-white text-[11px] font-bold uppercase tracking-wider hover:scale-105 active:scale-95 shadow-sm"
                          >
                            Publish
                          </button>
                        )}
                        {w.status === 'PUBLISHED' && (
                          <Link
                            href={`/weavers/${w.slug}`}
                            className="p-1.5 rounded-full hover:bg-black/5 text-black/60 hover:text-[#00A8FF] inline-flex items-center transition-colors"
                            title="View live dossier"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
