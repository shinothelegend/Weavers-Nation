'use client';
import { useLang } from '@/i18n/client';
export default function ErrorPage({ reset }: { reset: () => void }) {
  const { t } = useLang();
  return (
    <div className="flex flex-col items-center gap-6 py-20 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/art/spools.webp" alt="" width={760} height={760} className="h-auto w-60" /><h1 className="h-sec">{t('brokeTitle')}</h1><button type="button" onClick={reset} className="btn-saffron">{t('tryAgain')}</button>
    </div>
  );
}
