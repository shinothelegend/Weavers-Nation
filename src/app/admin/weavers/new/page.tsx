'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, CheckCircle, AlertCircle, Sparkles } from 'lucide-react';

export default function NewWeaverPage() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    location: '',
    primary_craft: '',
    craft_tradition: '',
    short_description: '',
    biography: '',
    imageUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80',
    featured: false,
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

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

  const handleSaveDraft = async () => {
    setLoading(true);
    setGeneralError(null);
    setFieldErrors({});

    try {
      let profileMediaId = null;
      if (formData.imageUrl) {
        const medRes = await fetch('/api/v1/admin/media', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: formData.imageUrl, alt_text: formData.name }),
        });
        if (medRes.ok) {
          const medData = await medRes.json();
          profileMediaId = medData.id;
        }
      }

      const res = await fetch('/api/v1/admin/weavers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          slug: formData.slug || formData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          location: formData.location,
          primary_craft: formData.primary_craft,
          craft_tradition: formData.craft_tradition,
          short_description: formData.short_description,
          biography: formData.biography,
          profile_media_id: profileMediaId,
          featured: formData.featured,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.error?.fields) {
          setFieldErrors(data.error.fields);
        }
        setGeneralError(data.error?.message || 'Failed to save draft.');
      } else {
        setSuccessMessage('Weaver saved as DRAFT successfully.');
        setTimeout(() => router.push('/admin'), 1200);
      }
    } catch (e: any) {
      setGeneralError(e.message || 'Error occurred while saving draft.');
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    setLoading(true);
    setGeneralError(null);
    setFieldErrors({});

    try {
      let profileMediaId = null;
      if (formData.imageUrl) {
        const medRes = await fetch('/api/v1/admin/media', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ url: formData.imageUrl, alt_text: formData.name }),
        });
        if (medRes.ok) {
          const medData = await medRes.json();
          profileMediaId = medData.id;
        }
      }

      const draftRes = await fetch('/api/v1/admin/weavers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          slug: formData.slug || formData.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          location: formData.location,
          primary_craft: formData.primary_craft,
          craft_tradition: formData.craft_tradition,
          short_description: formData.short_description,
          biography: formData.biography,
          profile_media_id: profileMediaId,
          featured: formData.featured,
        }),
      });

      const draftData = await draftRes.json();
      if (!draftRes.ok) {
        if (draftData.error?.fields) {
          setFieldErrors(draftData.error.fields);
        }
        setGeneralError(draftData.error?.message || 'Failed to initialize weaver.');
        setLoading(false);
        return;
      }

      const pubRes = await fetch(`/api/v1/admin/weavers/${draftData.id}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          slug: formData.slug || draftData.slug,
          location: formData.location,
          primary_craft: formData.primary_craft,
          profile_media_id: profileMediaId,
          craft_tradition: formData.craft_tradition,
          short_description: formData.short_description,
          biography: formData.biography,
        }),
      });

      const pubData = await pubRes.json();
      if (!pubRes.ok) {
        if (pubData.error?.fields) {
          setFieldErrors(pubData.error.fields);
        }
        setGeneralError(pubData.error?.message || 'Validation failed for publishing.');
      } else {
        setSuccessMessage('Master Weaver Published Successfully! Now visible in public directory.');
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
                Artisan Registry
              </span>
              <h1
                className="text-2xl font-serif italic font-bold text-black leading-tight"
                style={{ fontFamily: '"Instrument Serif", Georgia, serif' }}
              >
                Register New Master Weaver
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
          {/* Identity Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
                Master Weaver Name *
              </label>
              <input
                type="text"
                name="name"
                required
                value={formData.name}
                onChange={handleInputChange}
                placeholder="e.g. Ustad Bashir Ahmed"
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
                Slug (URL Identifier) *
              </label>
              <input
                type="text"
                name="slug"
                value={formData.slug}
                onChange={handleInputChange}
                placeholder="e.g. ustad-bashir-ahmed"
                className={`w-full bg-[#F4FAFF] border rounded-xl text-sm text-black px-4 py-3 focus:outline-none transition-colors ${
                  fieldErrors.slug ? 'border-red-500' : 'border-black/10 focus:border-[#00A8FF]'
                }`}
              />
              {fieldErrors.slug && (
                <p className="text-[11px] text-red-500 font-mono mt-1">{fieldErrors.slug}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
                Location / Region *
              </label>
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleInputChange}
                placeholder="e.g. Varanasi, Uttar Pradesh"
                className={`w-full bg-[#F4FAFF] border rounded-xl text-sm text-black px-4 py-3 focus:outline-none transition-colors ${
                  fieldErrors.location ? 'border-red-500' : 'border-black/10 focus:border-[#00A8FF]'
                }`}
              />
              {fieldErrors.location && (
                <p className="text-[11px] text-red-500 font-mono mt-1">{fieldErrors.location}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
                Primary Craft *
              </label>
              <input
                type="text"
                name="primary_craft"
                value={formData.primary_craft}
                onChange={handleInputChange}
                placeholder="e.g. Silk & Zari Brocade"
                className={`w-full bg-[#F4FAFF] border rounded-xl text-sm text-black px-4 py-3 focus:outline-none transition-colors ${
                  fieldErrors.primary_craft ? 'border-red-500' : 'border-black/10 focus:border-[#00A8FF]'
                }`}
              />
              {fieldErrors.primary_craft && (
                <p className="text-[11px] text-red-500 font-mono mt-1">{fieldErrors.primary_craft}</p>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
              Craft Tradition / Lineage
            </label>
            <input
              type="text"
              name="craft_tradition"
              value={formData.craft_tradition}
              onChange={handleInputChange}
              placeholder="e.g. Banarasi Kadwa Handloom Pit-Weaving"
              className="w-full bg-[#F4FAFF] border border-black/10 rounded-xl text-sm text-black px-4 py-3 focus:outline-none focus:border-[#00A8FF]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
              Profile Photo URL *
            </label>
            <input
              type="url"
              name="imageUrl"
              value={formData.imageUrl}
              onChange={handleInputChange}
              placeholder="https://images.unsplash.com/..."
              className={`w-full bg-[#F4FAFF] border rounded-xl text-sm text-black px-4 py-3 focus:outline-none transition-colors ${
                fieldErrors.profile_media_id ? 'border-red-500' : 'border-black/10 focus:border-[#00A8FF]'
              }`}
            />
            {fieldErrors.profile_media_id && (
              <p className="text-[11px] text-red-500 font-mono mt-1">{fieldErrors.profile_media_id}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
              Short Description (max 280 chars)
            </label>
            <input
              type="text"
              name="short_description"
              maxLength={280}
              value={formData.short_description}
              onChange={handleInputChange}
              placeholder="A concise summary of the artisan's signature technique..."
              className="w-full bg-[#F4FAFF] border border-black/10 rounded-xl text-sm text-black px-4 py-3 focus:outline-none focus:border-[#00A8FF]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
              Extended Biography
            </label>
            <textarea
              name="biography"
              rows={4}
              value={formData.biography}
              onChange={handleInputChange}
              placeholder="Generational lineage, years active on the loom, notable patrons..."
              className="w-full bg-[#F4FAFF] border border-black/10 rounded-xl text-sm text-black p-4 focus:outline-none focus:border-[#00A8FF]"
            />
          </div>

          <div className="pt-2">
            <label className="flex items-center space-x-3 cursor-pointer text-xs font-medium text-black">
              <input
                type="checkbox"
                name="featured"
                checked={formData.featured}
                onChange={handleInputChange}
                className="rounded border-black/20 text-[#00A8FF] focus:ring-0 w-4 h-4"
              />
              <span>Feature this master artisan on the platform home page</span>
            </label>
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
              <span>{loading ? 'Processing...' : 'Publish Weaver'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
