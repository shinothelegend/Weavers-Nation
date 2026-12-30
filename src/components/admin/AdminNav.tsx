'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ExternalLink, LayoutDashboard, LogOut, Shirt, Sparkles, Tags, Users } from 'lucide-react';
import { Logo } from '@/components/ui/Logo';
import { ThemeButton } from '@/components/ui/Theme';
import { call } from './api';

const LINKS = [['/admin', 'Dashboard', LayoutDashboard], ['/admin/weavers', 'Weavers', Users], ['/admin/designers', 'Designers', Sparkles], ['/admin/products', 'Products', Shirt], ['/admin/categories', 'Categories', Tags]] as const;

export function AdminNav({ email }: { email: string }) {
  const path = usePathname();
  const item = 'flex min-h-[48px] shrink-0 items-center gap-3 rounded-[14px] px-4 font-semibold';
  return (
    <header className="on-dark bg-navy text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
      <div className="flex items-center justify-between px-4 py-4 lg:px-6 lg:py-7"><Link href="/admin" aria-label="Dashboard"><Logo light /></Link></div>
      <nav aria-label="Admin" className="scroll-x gap-1 px-3 pb-3 lg:flex-1 lg:flex-col lg:px-4">
        {LINKS.map(([href, label, Icon]) => {
          const on = href === '/admin' ? path === href : path.startsWith(href);
          return <Link key={href} href={href} aria-current={on ? 'page' : undefined} className={`${item} ${on ? 'bg-saffron text-ink' : 'hover:bg-white/10'}`}><Icon size={20} />{label}</Link>;
        })}
        <a href="/" target="_blank" className={`${item} hover:bg-white/10 lg:mt-auto`}><ExternalLink size={20} />Open shop</a>
        <ThemeButton label="Dark mode" className={`${item} text-left hover:bg-white/10`} />
        <button type="button" onClick={async () => { await call('logout', { method: 'POST' }).catch(() => {}); location.assign('/admin/login'); }} className={`${item} text-left hover:bg-white/10`}><LogOut size={20} />Sign out</button>
        <p className="hidden truncate px-4 pb-6 pt-2 text-[.9rem] text-[#c9cbe8] lg:block" title={email}>{email}</p>
      </nav>
    </header>
  );
}
