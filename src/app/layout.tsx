import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/google-sans';
import { getLang } from '@/i18n/server';
import { LangProvider } from '@/i18n/client';
import './globals.css';


export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'),
  title: { default: 'Weavers Nation | Indian handloom, from the weaver', template: '%s | Weavers Nation' },
  description: 'Sarees, dupattas, shawls and fabric from India’s handloom towns, with the weaver’s name on every piece.',
  icons: { icon: '/icon.svg' },
  openGraph: { siteName: 'Weavers Nation', type: 'website', locale: 'en_IN' },
};
export const viewport: Viewport = { themeColor: '#17196B', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = getLang();
  return (
    <html lang={lang}>
      <body><LangProvider lang={lang}>{children}</LangProvider></body>
    </html>
  );
}
