import { cookies } from 'next/headers';
import { isLang, LANG_COOKIE, translator, type Lang } from './dict';

export function getLang(): Lang {
  const v = cookies().get(LANG_COOKIE)?.value;
  return isLang(v) ? v : 'en';
}
export const getT = () => translator(getLang());
