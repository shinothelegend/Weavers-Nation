'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle, AlertCircle, Sparkles } from 'lucide-react';

export default function NewProductPage() {
  const router = useRouter();

  const [categories, setCategories] = useState<any[]>([]);
  const [weavers, setWeavers] = useState<any[]>([]);
  const [designers, setDesigners] = useState<any[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    sku: '',
    category_id: '',
    weaver_id: '',
    designer_id: '',
    craft: '',
    price: '',
    currency_code: 'USD',
    availability: true,
    short_description: '',
    description: '',
    featured: false,
    primaryImageUrl: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1200&q=80',
    secondaryImageUrl: '',
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadMetadata() {
      try {
        const [catRes, weavRes, desRes] = await Promise.all([
          fetch('/api/v1/categories'),
          fetch('/api/v1/admin/weavers'),
          fetch('/api/v1/designers'),
        ]);

        if (catRes.ok) {
          const cats = await catRes.json();
          setCategories(cats);
          if (cats.length > 0) {
            setFormData((prev) => ({ ...prev, category_id: prev.category_id || cats[0].id }));
          }
        }

        if (weavRes.ok) {
          const wList = await weavRes.json();
          setWeavers(wList);
          const pubWeaver = wList.find((w: any) => w.status === 'PUBLISHED') || wList[0];
          if (pubWeaver) {
            setFormData((prev) => ({ ...prev, weaver_id: prev.weaver_id || pubWeaver.id }));
          }
        }

        if (desRes.ok) {
          setDesigners(await desRes.json());
        }
      } catch (e) {
        console.error('Failed to load form options:', e);
      } finally {
        setLoadingMeta(false);
      }
    }
    loadMetadata();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });
    }
  };

  const buildImagesArray = () => {
    const images = [];
    if (formData.primaryImageUrl) {
      images.push({ url: formData.primaryImageUrl, is_primary: true });
    }
    if (formData.secondaryImageUrl) {
      images.push({ url: formData.secondaryImageUrl, is_primary: false });
    }
    return images;
  };

  const handleSaveDraft = async () => {
    setLoading(true);
    setGeneralError(null);
    setFieldErrors({});

    try {
      const res = await fetch('/api/v1/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          slug: formData.slug || formData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          sku: formData.sku || `WN-${Math.floor(1000 + Math.random() * 9000)}`,
          category_id: formData.category_id,
          weaver_id: formData.weaver_id,
          designer_id: formData.designer_id || null,
          craft: formData.craft,
          price: formData.price || '0',
          currency_code: formData.currency_code,
          availability: formData.availability,
          short_description: formData.short_description,
          description: formData.description,
          featured: formData.featured,
          images: buildImagesArray(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.error?.fields) {
          setFieldErrors(data.error.fields);
        }
        setGeneralError(data.error?.message || 'Failed to save product draft.');
      } else {
        setSuccessMessage('Product draft saved successfully.');
        setTimeout(() => router.push('/admin'), 1200);
      }
    } catch (e: any) {
      setGeneralError(e.message || 'Error occurred while saving product draft.');
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    setLoading(true);
    setGeneralError(null);
    setFieldErrors({});

    try {
      const draftRes = await fetch('/api/v1/admin/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          slug: formData.slug || formData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          sku: formData.sku || `WN-${Math.floor(1000 + Math.random() * 9000)}`,
          category_id: formData.category_id,
          weaver_id: formData.weaver_id,
          designer_id: formData.designer_id || null,
          craft: formData.craft,
          price: formData.price,
          currency_code: formData.currency_code,
          availability: formData.availability,
          short_description: formData.short_description,
          description: formData.description,
          featured: formData.featured,
          images: buildImagesArray(),
        }),
      });

      const draftData = await draftRes.json();
      if (!draftRes.ok) {
        if (draftData.error?.fields) {
          setFieldErrors(draftData.error.fields);
        }
        setGeneralError(draftData.error?.message || 'Failed to create product draft.');
        setLoading(false);
        return;
      }

      const pubRes = await fetch(`/api/v1/admin/products/${draftData.id}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          slug: formData.slug || draftData.slug,
          sku: formData.sku || draftData.sku,
          price: formData.price,
          currency_code: formData.currency_code,
          availability: formData.availability,
          category_id: formData.category_id,
          weaver_id: formData.weaver_id,
          designer_id: formData.designer_id || null,
          craft: formData.craft,
          short_description: formData.short_description,
          description: formData.description,
          featured: formData.featured,
          images: buildImagesArray(),
        }),
      });

      const pubData = await pubRes.json();
      if (!pubRes.ok) {
        if (pubData.error?.fields) {
          setFieldErrors(pubData.error.fields);
        }
        setGeneralError(pubData.error?.message || 'Validation failed for publishing.');
      } else {
        setSuccessMessage('Heirloom Product Published Successfully! Live in public marketplace catalog.');
        setTimeout(() => router.push('/admin'), 1200);
      }
    } catch (e: any) {
      setGeneralError(e.message || 'Error occurred while publishing.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFCFF] text-black">
      {/* Header */}
      <div className="border-b border-black/10 bg-white/80 backdrop-blur-md sticky top-0 z-30 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Link
              href="/admin"
              className="p-2 rounded-full border border-black/10 bg-white hover:bg-[#EFF8FF] text-black hover:scale-105 active:scale-95 transition-all shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <span className="text-[11px] font-mono uppercase tracking-widest text-[#00A8FF] font-semibold">
                Artisanal Registry
              </span>
              <h1
                className="text-2xl font-serif italic font-bold text-black leading-tight"
                style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
              >
                Register New Heirloom Product
              </h1>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {generalError && (
          <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{generalError}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center space-x-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={(e) => e.preventDefault()} className="space-y-8 bg-white border border-black/10 rounded-3xl p-8 sm:p-10 shadow-[0_4px_24px_rgba(0,0,0,0.04)]">
          {/* Section 1: Core Identifiers */}
          <div className="space-y-4">
            <h3 className="text-xs font-mono uppercase tracking-widest text-[#00A8FF] font-semibold border-b border-black/5 pb-2">
              1. Basic Identifiers
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
                  Product Name *
                </label>
                <input
                  type="text"
                  name="name"
                  required
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g. Varanasi Kadwa Royal Saree"
                  className={`w-full bg-[#F4FAFF] border rounded-xl text-sm text-black px-4 py-3 focus:outline-none transition-colors ${
                    fieldErrors.name ? 'border-red-500' : 'border-black/10 focus:border-[#00A8FF]'
                  }`}
                />
                {fieldErrors.name && (
                  <p className="text-[11px] text-red-500 font-mono mt-1">{fieldErrors.name}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
                  Slug (Public Route) *
                </label>
                <input
                  type="text"
                  name="slug"
                  value={formData.slug}
                  onChange={handleInputChange}
                  placeholder="e.g. varanasi-kadwa-royal-saree"
                  className={`w-full bg-[#F4FAFF] border rounded-xl text-sm text-black px-4 py-3 focus:outline-none transition-colors ${
                    fieldErrors.slug ? 'border-red-500' : 'border-black/10 focus:border-[#00A8FF]'
                  }`}
                />
                {fieldErrors.slug && (
                  <p className="text-[11px] text-red-500 font-mono mt-1">{fieldErrors.slug}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
                  Stock Keeping Unit (SKU) *
                </label>
                <input
                  type="text"
                  name="sku"
                  value={formData.sku}
                  onChange={handleInputChange}
                  placeholder="e.g. WN-BN-101"
                  className={`w-full bg-[#F4FAFF] border rounded-xl text-sm text-black px-4 py-3 focus:outline-none transition-colors font-mono ${
                    fieldErrors.sku ? 'border-red-500' : 'border-black/10 focus:border-[#00A8FF]'
                  }`}
                />
                {fieldErrors.sku && (
                  <p className="text-[11px] text-red-500 font-mono mt-1">{fieldErrors.sku}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
                  Price (USD) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  name="price"
                  value={formData.price}
                  onChange={handleInputChange}
                  placeholder="e.g. 1850.00"
                  className={`w-full bg-[#F4FAFF] border rounded-xl text-sm text-black px-4 py-3 focus:outline-none transition-colors font-mono ${
                    fieldErrors.price ? 'border-red-500' : 'border-black/10 focus:border-[#00A8FF]'
                  }`}
                />
                {fieldErrors.price && (
                  <p className="text-[11px] text-red-500 font-mono mt-1">{fieldErrors.price}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
                  Craft Technique
                </label>
                <input
                  type="text"
                  name="craft"
                  value={formData.craft}
                  onChange={handleInputChange}
                  placeholder="e.g. Kadwa Handloom"
                  className="w-full bg-[#F4FAFF] border border-black/10 rounded-xl text-sm text-black px-4 py-3 focus:outline-none focus:border-[#00A8FF]"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Domain Relationships */}
          <div className="space-y-4 pt-4 border-t border-black/5">
            <h3 className="text-xs font-mono uppercase tracking-widest text-[#00A8FF] font-semibold border-b border-black/5 pb-2">
              2. Domain Relationships (Weaver & Category)
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
                  Category (Active Required) *
                </label>
                <select
                  name="category_id"
                  value={formData.category_id}
                  onChange={handleInputChange}
                  className={`w-full bg-[#F4FAFF] border rounded-xl text-sm text-black px-4 py-3 focus:outline-none ${
                    fieldErrors.category_id ? 'border-red-500' : 'border-black/10 focus:border-[#00A8FF]'
                  }`}
                >
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.is_active ? '' : '(Inactive)'}
                    </option>
                  ))}
                </select>
                {fieldErrors.category_id && (
                  <p className="text-[11px] text-red-500 font-mono mt-1">{fieldErrors.category_id}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
                  Master Weaver (Published Required) *
                </label>
                <select
                  name="weaver_id"
                  value={formData.weaver_id}
                  onChange={handleInputChange}
                  className={`w-full bg-[#F4FAFF] border rounded-xl text-sm text-black px-4 py-3 focus:outline-none ${
                    fieldErrors.weaver_id ? 'border-red-500' : 'border-black/10 focus:border-[#00A8FF]'
                  }`}
                >
                  <option value="">Select Master Weaver</option>
                  {weavers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} [{w.status}]
                    </option>
                  ))}
                </select>
                {fieldErrors.weaver_id && (
                  <p className="text-[11px] text-red-500 font-mono mt-1">{fieldErrors.weaver_id}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
                Collaborative Designer (Optional)
              </label>
              <select
                name="designer_id"
                value={formData.designer_id}
                onChange={handleInputChange}
                className="w-full bg-[#F4FAFF] border border-black/10 rounded-xl text-sm text-black px-4 py-3 focus:outline-none"
              >
                <option value="">No Designer Collaboration (Pure Artisan Heritage)</option>
                {designers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.specialization})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Section 3: Visual Assets */}
          <div className="space-y-4 pt-4 border-t border-black/5">
            <h3 className="text-xs font-mono uppercase tracking-widest text-[#00A8FF] font-semibold border-b border-black/5 pb-2">
              3. Visual Assets (Primary Image Required to Publish)
            </h3>

            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
                Primary Image URL *
              </label>
              <input
                type="url"
                name="primaryImageUrl"
                value={formData.primaryImageUrl}
                onChange={handleInputChange}
                placeholder="https://images.unsplash.com/..."
                className={`w-full bg-[#F4FAFF] border rounded-xl text-sm text-black px-4 py-3 focus:outline-none transition-colors ${
                  fieldErrors.primaryImage ? 'border-red-500' : 'border-black/10 focus:border-[#00A8FF]'
                }`}
              />
              {fieldErrors.primaryImage && (
                <p className="text-[11px] text-red-500 font-mono mt-1">{fieldErrors.primaryImage}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
                Secondary Detail Image URL (Optional)
              </label>
              <input
                type="url"
                name="secondaryImageUrl"
                value={formData.secondaryImageUrl}
                onChange={handleInputChange}
                placeholder="https://images.unsplash.com/..."
                className="w-full bg-[#F4FAFF] border border-black/10 rounded-xl text-sm text-black px-4 py-3 focus:outline-none focus:border-[#00A8FF]"
              />
            </div>
          </div>

          {/* Section 4: Descriptions */}
          <div className="space-y-4 pt-4 border-t border-black/5">
            <h3 className="text-xs font-mono uppercase tracking-widest text-[#00A8FF] font-semibold border-b border-black/5 pb-2">
              4. Provenance & Curatorial Notes
            </h3>

            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
                Short Description (max 300 chars)
              </label>
              <input
                type="text"
                name="short_description"
                maxLength={300}
                value={formData.short_description}
                onChange={handleInputChange}
                placeholder="Brief curatorial note regarding motifs and thread density..."
                className="w-full bg-[#F4FAFF] border border-black/10 rounded-xl text-sm text-black px-4 py-3 focus:outline-none focus:border-[#00A8FF]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
                Full Description & Craft Technical Details
              </label>
              <textarea
                name="description"
                rows={4}
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Technique, loom type, raw material composition, days to weave..."
                className="w-full bg-[#F4FAFF] border border-black/10 rounded-xl text-sm text-black p-4 focus:outline-none focus:border-[#00A8FF]"
              />
            </div>

            <div className="flex flex-wrap gap-6 pt-2">
              <label className="flex items-center space-x-2.5 cursor-pointer text-xs font-medium text-black">
                <input
                  type="checkbox"
                  name="availability"
                  checked={formData.availability}
                  onChange={handleInputChange}
                  className="rounded border-black/20 text-[#00A8FF] focus:ring-0 w-4 h-4"
                />
                <span>Available for immediate patron acquisition</span>
              </label>

              <label className="flex items-center space-x-2.5 cursor-pointer text-xs font-medium text-black">
                <input
                  type="checkbox"
                  name="featured"
                  checked={formData.featured}
                  onChange={handleInputChange}
                  className="rounded border-black/20 text-[#00A8FF] focus:ring-0 w-4 h-4"
                />
                <span>Feature piece on platform home page</span>
              </label>
            </div>
          </div>

          {/* Action Buttons with springy hover animations */}
          <div className="pt-6 border-t border-black/10 flex flex-col sm:flex-row items-center justify-end gap-4">
            <button
              type="button"
              disabled={loading}
              onClick={handleSaveDraft}
              className="w-full sm:w-auto px-6 py-3 rounded-full border border-black/20 text-black text-xs font-semibold uppercase tracking-wider hover:bg-black/5 hover:scale-105 active:scale-95 transition-all disabled:opacity-50"
            >
              Save As Draft
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handlePublish}
              className="w-full sm:w-auto px-8 py-3.5 rounded-full bg-[#00A8FF] text-white text-xs font-bold uppercase tracking-[0.2em] shadow-[0_4px_16px_rgba(0,168,255,0.3)] hover:bg-[#0090DC] hover:scale-105 active:scale-95 transition-all duration-300 disabled:opacity-50 flex items-center justify-center space-x-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>{loading ? 'Processing...' : 'Publish Product'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
