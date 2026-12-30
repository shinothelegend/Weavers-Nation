import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { currentAdmin } from '@/lib/auth';
import { LoginForm } from '@/components/admin/LoginForm';
import { Logo } from '@/components/ui/Logo';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };

export default async function Login({ searchParams }: { searchParams: { next?: string } }) {
  const next = searchParams.next && /^\/admin(\/|$)/.test(searchParams.next) ? searchParams.next : '/admin';
  if (await currentAdmin()) redirect(next);
  return (
    <main className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col justify-center px-6 py-12 sm:px-16">
        <div className="mx-auto w-full max-w-[400px]"><Logo /><h1 className="mb-8 mt-12 font-display text-[2.3rem] leading-tight text-navy">Marketplace admin</h1><LoginForm next={next} /></div>
      </div>
      <div className="relative hidden place-items-center bg-saffron-tint lg:grid">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/loom.webp" alt="" width={760} height={633} className="h-auto w-[72%] max-w-[600px]" /><div className="border-ikat absolute inset-x-0 bottom-0" />
      </div>
    </main>
  );
}
