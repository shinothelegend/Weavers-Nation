import Link from 'next/link';
export function Nothing({ title, href, label, art = 'spools' }: { title: string; href: string; label: string; art?: 'spools' | 'charkha' | 'loom' }) {
  return (
    <div className="flex flex-col items-center gap-6 py-14 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/art/${art}.webp`} alt="" width={760} height={art === 'loom' ? 633 : art === 'charkha' ? 546 : 760} className="bob h-auto w-60 sm:w-72" />
      <h2 className="h-sec">{title}</h2>
      <Link href={href} className="btn-saffron">{label}</Link>
    </div>
  );
}
