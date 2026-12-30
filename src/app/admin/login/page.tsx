'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Lock, Mail, ArrowRight, AlertCircle } from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('admin@weaversnation.com');
  const [password, setPassword] = useState('AdminPass123!');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/v1/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error?.message || 'Authentication failed. Please verify credentials.');
      } else {
        router.push('/admin');
        router.refresh();
      }
    } catch (e: any) {
      setError(e.message || 'Network error during login.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center bg-gradient-to-b from-[#EFF8FF] to-[#FAFCFF] px-4 py-12">
      <div className="w-full max-w-md bg-white border border-black/10 rounded-3xl p-8 sm:p-10 shadow-[0_16px_40px_rgba(0,168,255,0.08)] relative">
        <div className="flex items-center space-x-3 mb-8 pb-4 border-b border-black/5">
          <div className="w-10 h-10 rounded-2xl bg-[#00A8FF] flex items-center justify-center text-white shadow-md">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base font-bold uppercase tracking-wider text-black">
              Admin Control Plane
            </h1>
            <p className="text-[11px] font-mono text-black/50">
              Weavers Nation Platform Registry
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center space-x-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
              Admin Identity / Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-black/40 absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@weaversnation.com"
                className="w-full bg-[#F4FAFF] border border-black/10 rounded-xl text-sm text-black pl-10 pr-3 py-3 focus:outline-none focus:border-[#00A8FF] transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono uppercase tracking-wider text-black/70 font-semibold block">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-black/40 absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-[#F4FAFF] border border-black/10 rounded-xl text-sm text-black pl-10 pr-3 py-3 focus:outline-none focus:border-[#00A8FF] transition-colors"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 rounded-full bg-black text-white font-semibold text-xs uppercase tracking-[0.2em] flex items-center justify-center space-x-2 shadow-[0_4px_16px_rgba(0,0,0,0.15)] hover:bg-[#00A8FF] hover:scale-[1.02] active:scale-95 transition-all duration-300 disabled:opacity-50"
            >
              <span>{loading ? 'Authenticating...' : 'Sign Into Control Plane'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>

        <div className="mt-8 pt-4 border-t border-black/5 text-center">
          <p className="text-[11px] font-mono text-black/50">
            Seed credentials: <span className="font-semibold text-black">admin@weaversnation.com</span> / <span className="font-semibold text-black">AdminPass123!</span>
          </p>
        </div>
      </div>
    </div>
  );
}
