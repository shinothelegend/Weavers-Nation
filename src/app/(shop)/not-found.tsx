import { getT } from '@/i18n/server';
import { Nothing } from '@/components/shop/Nothing';
export default function NotFound() { const t = getT(); return <Nothing art="charkha" title={t('lostTitle')} href="/products" label={t('allPieces')} />; }
