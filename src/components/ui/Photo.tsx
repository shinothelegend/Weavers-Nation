'use client';
import { useEffect, useRef, useState } from 'react';

interface Props { src: string | null | undefined; alt: string; sizes?: string; eager?: boolean; className?: string; imgClass?: string; style?: React.CSSProperties; width?: number; height?: number }

/** Responsive photo. Asks Unsplash and our own renders for the size it needs, and falls back to woven cloth if a file is missing. */
export function Photo({ src, alt, sizes = '100vw', eager, className = '', imgClass = '', style, width = 960, height = 1200 }: Props) {
  const [bad, setBad] = useState(false);
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => { const i = ref.current; setBad(!!i && i.complete && i.naturalWidth === 0); }, [src]);
  if (!src || bad) return <div role="img" aria-label={alt} className={`photo weave bg-navy-tint ${className}`} style={style}><div className="border-ikat absolute inset-x-0 bottom-0 opacity-60" /></div>;
  const set = src.includes('images.unsplash.com')
    ? [400, 700, 1100, 1600].map((w) => `${src.replace(/([?&])w=\d+/, `$1w=${w}`)} ${w}w`).join(', ')
    : /^\/textiles\/[^/]+\.webp$/.test(src) ? `${src.replace('/textiles/', '/textiles/sm/')} 480w, ${src} 960w` : undefined;
  return (
    <div className={`photo ${className}`} style={style}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={ref} src={src} srcSet={set} sizes={sizes} alt={alt} width={width} height={height} loading={eager ? 'eager' : 'lazy'} decoding="async" {...(eager ? { fetchPriority: 'high' as const } : {})}
        onError={() => setBad(true)} className={`h-full w-full object-cover ${imgClass}`} />
    </div>
  );
}
