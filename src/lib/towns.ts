/** Town names in the script people there read. Unknown towns simply show their English name. */
const TOWNS: Record<string, [string, string]> = {
  pochampally: ['పోచంపల్లి', 'te'], gadwal: ['గద్వాల', 'te'], mangalagiri: ['మంగళగిరి', 'te'], hyderabad: ['హైదరాబాద్', 'te'],
  kanchipuram: ['காஞ்சிபுரம்', 'ta'], varanasi: ['वाराणसी', 'hi'], kullu: ['कुल्लू', 'hi'], 'new delhi': ['नई दिल्ली', 'hi'],
  phulia: ['ফুলিয়া', 'bn'], bargarh: ['ବରଗଡ଼', 'or'], bhujodi: ['ભુજોડી', 'gu'], srinagar: ['سرینگر', 'ur'], bengaluru: ['ಬೆಂಗಳೂರು', 'kn'],
};
export function town(location?: string | null) {
  const name = location?.split(',')[0].trim() || '';
  const t = TOWNS[name.toLowerCase()];
  return { name, native: t?.[0] || null, lang: t?.[1] || 'en' };
}
