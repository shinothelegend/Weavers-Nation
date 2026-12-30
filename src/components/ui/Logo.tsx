/** The woven globe: three flag-coloured latitudes with navy longitudes passing over one and under the next. */
export function LogoMark({ size = 40, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="32" fill="#17196B" /><circle className="only-dark" cx="32" cy="32" r="31.2" fill="none" stroke="#5A5EB8" strokeWidth="1.6" />
      <path fill="#F58220" d="M9.6 20.5a27.6 27.6 0 0 1 44.8 0z" />
      <path fill="#fff" d="M7.9 23.5h48.2a27.6 27.6 0 0 1 0 17H7.9a27.6 27.6 0 0 1 0-17z" />
      <path fill="#1F9A4B" d="M9.6 43.5h44.8a27.6 27.6 0 0 1-44.8 0z" />
      <g fill="none" stroke="#17196B" strokeWidth="4.6">
        <path d="M32 2v18.5M32 43.5V62" />
        <path d="M19.4 23.5a36 36 0 0 0 0 17M44.6 23.5a36 36 0 0 1 0 17" />
      </g>
    </svg>
  );
}
export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark size={42} />
      <span className={`font-display text-[1.08rem] leading-[1.05] tracking-[-.03em] sm:text-[1.2rem] ${light ? 'text-white' : 'text-navy'}`} lang="en">Weavers<br />Nation</span>
    </span>
  );
}
