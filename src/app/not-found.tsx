import { getT } from '@/i18n/server';
import { Nothing } from '@/components/shop/Nothing';
import { Shell } from '@/components/shop/Shell';
export default function NotFound() { const t = getT(); return <Shell><Nothing art="charkha" title={t('lostTitle')} href="/" label={t('goHome')} /></Shell>; }
