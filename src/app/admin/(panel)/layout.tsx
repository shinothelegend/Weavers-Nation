import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { currentAdmin } from '@/lib/auth';
import { AdminNav } from '@/components/admin/AdminNav';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: { default: 'Admin', template: '%s | Admin' }, robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await currentAdmin();
  if (!admin) redirect(`/admin/login?next=${encodeURIComponent(headers().get('x-path') || '/admin')}`);
  return <div className="min-h-screen bg-white lg:grid lg:grid-cols-[250px_minmax(0,1fr)]"><AdminNav email={admin.email} /><main id="main" className="min-w-0 px-4 pb-32 pt-6 sm:px-8 lg:px-10 lg:pt-9"><div className="mx-auto max-w-[1280px]">{children}</div></main></div>;
}
