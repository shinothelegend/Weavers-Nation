'use client';
import { useEffect, useRef, type MutableRefObject, type RefObject } from 'react';
import { useLang } from '@/i18n/client';

/** What the wheel and the loom tell each other. */
export interface Link { spin: number; weaving: boolean; paused: boolean; fell: number; wake: () => void; spun: () => void }
export const WEAVE = 46;                  // degrees a second at which the loom runs at its normal pace
const IDLE = 15, PUSH = 300, FASTEST = 620;
const FRAMES = 36, STEP = 45, COLS = 6;   // the wheel looks the same every 45 degrees, so 36 frames turn it for ever
// Fractions of charkha.webp, printed by art/render_props.py
const WHEEL = { w: 0.6213, h: 0.8599 }, TIP = { x: 0.9725, y: 0.686 }, HUB = { x: 0.3307, y: 0.4618 };

/**
 * The spinning wheel beside the loom. Its frames are 3D renders, so light stays put while the wheel turns.
 * Drag or tap to spin it; the yarn runs from its spindle to the cloth and the loom keeps pace.
 */
export function Charkha({ link, hero, loom }: { link: MutableRefObject<Link>; hero: RefObject<HTMLElement>; loom: RefObject<HTMLElement> }) {
  const { t } = useLang();
  const btn = useRef<HTMLButtonElement>(null), cv = useRef<HTMLCanvasElement>(null), still = useRef<HTMLImageElement>(null);
  const yarn = useRef<SVGPathElement>(null), twist = useRef<SVGPathElement>(null), svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const b = btn.current!, c = cv.current!, base = still.current!, g = c.getContext('2d')!, L = link.current;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sheet = new Image(); let ready = false;
    let turn = 0, shown = -1, last = 0, raf = 0, seen = true, dead = false, clock = 0;
    let held: { a: number; at: number; moved: number } | null = null, skipClick = false;
    let box = { W: 0, H: 0, tipX: 0, tipY: 0, endX: 0, loomTop: 0, side: true };

    const measure = () => {
      const h = hero.current!.getBoundingClientRect(), r = c.getBoundingClientRect(), l = loom.current!.getBoundingClientRect();
      const k = Math.min(devicePixelRatio || 1, 2), W = Math.round(r.width * k), H = Math.round(r.height * k);
      if (W !== c.width || H !== c.height) { c.width = W; c.height = H; shown = -1; if (ready) g.drawImage(base, 0, 0, W, H); }
      const side = l.left > r.left + 40;
      box = { W, H, tipX: r.left - h.left + r.width * TIP.x, tipY: r.top - h.top + r.height * TIP.y, endX: side ? l.left - h.left + 5 : l.right - h.left - 5, loomTop: l.top - h.top, side };
      svg.current!.setAttribute('viewBox', `0 0 ${h.width} ${h.height}`);
    };
    const draw = () => {
      if (ready) {
        const f = Math.floor((((turn % STEP) + STEP) % STEP) / STEP * FRAMES) % FRAMES;
        if (f !== shown) {
          const w = Math.round(box.W * WHEEL.w), h = Math.round(box.H * WHEEL.h), s = sheet.width / COLS, sh = sheet.height / COLS;
          g.clearRect(0, 0, w, h); g.drawImage(sheet, (f % COLS) * s, Math.floor(f / COLS) * sh, s, sh, 0, 0, w, h); shown = f;
        }
      }
      const { tipX: x, tipY: y, endX: ex, side } = box, ey = box.loomTop + L.fell;
      const slack = L.weaving ? 12 : 30, buzz = Math.sin(clock * 26) * Math.min(3, Math.abs(L.spin) / 60);
      const mx = side ? (x + ex) / 2 : ex + 4, my = side ? Math.max(y, ey) * 0.5 + Math.min(y, ey) * 0.5 + slack + buzz : (y + ey) / 2;
      const d = `M${x.toFixed(1)} ${y.toFixed(1)}Q${(mx + (side ? 0 : buzz)).toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
      yarn.current!.setAttribute('d', d); twist.current!.setAttribute('d', d);
      twist.current!.style.strokeDashoffset = String(-(turn * 0.55) % 900);
    };
    const tick = (now: number) => {
      raf = 0;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; clock += dt;
      if (!held) {
        const want = L.paused || calm ? 0 : L.weaving ? WEAVE : IDLE;
        L.spin += (want - L.spin) * Math.min(1, dt * (Math.abs(L.spin) > WEAVE ? 0.75 : 1.8));
        if (!want && Math.abs(L.spin) < 0.6) L.spin = 0;
        turn += L.spin * dt;
      }
      draw();
      if (L.spin || held || !(L.paused || calm)) go();
    };
    const go = () => { if (!raf && seen && !dead && !document.hidden) raf = requestAnimationFrame(tick); };
    const wake = () => { if (!raf) last = performance.now(); go(); };
    L.wake = wake;

    const angle = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return (Math.atan2(e.clientY - r.top - r.height * HUB.y, e.clientX - r.left - r.width * HUB.x) * 180) / Math.PI; };
    const down = (e: PointerEvent) => { if (e.button) return; held = { a: angle(e), at: e.timeStamp, moved: 0 }; b.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => {
      if (!held) return;
      const a = angle(e); let d = a - held.a; if (d > 180) d -= 360; if (d < -180) d += 360;
      const dt = Math.max(0.008, (e.timeStamp - held.at) / 1000);
      turn += d; held.moved += Math.abs(d); held.a = a; held.at = e.timeStamp;
      L.spin = Math.max(-FASTEST, Math.min(FASTEST, L.spin * 0.6 + (d / dt) * 0.4));
      if (held.moved > 4) L.spun();
      wake();
    };
    const up = () => { if (!held) return; skipClick = held.moved > 4; held = null; wake(); };
    const click = () => { if (skipClick) { skipClick = false; return; } L.spin = Math.min(FASTEST, Math.max(L.spin, 0) + PUSH); L.spun(); wake(); };
    const on: [string, any][] = [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up], ['click', click]];
    on.forEach(([k, f]) => b.addEventListener(k, f));

    const ro = new ResizeObserver(() => { measure(); draw(); wake(); }); ro.observe(hero.current!); ro.observe(c);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }); io.observe(hero.current!);
    const vis = () => wake(); document.addEventListener('visibilitychange', vis);
    measure(); draw(); wake();
    sheet.src = '/art/charkha-spin.webp';
    Promise.all([sheet.decode(), base.decode()]).then(() => {
      if (dead) return;
      ready = true; g.drawImage(base, 0, 0, c.width, c.height); draw(); c.style.opacity = '1'; base.style.opacity = '0';
    }).catch(() => { /* the still picture stays */ });
    return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', vis); on.forEach(([k, f]) => b.removeEventListener(k, f)); L.wake = () => {}; };
  }, [link, hero, loom]);

  return (
    <>
      <div className="charkha-room relative order-2 h-[248px] overflow-hidden sm:h-[380px] lg:order-1 lg:h-auto">
        <div aria-hidden="true" className="jharokha charkha-sky absolute bottom-[17%] left-1/2 top-[7%] w-[94%] -translate-x-1/2 sm:w-[66%] lg:top-[12%] lg:w-[93%] lg:max-w-[780px]" />
        <div aria-hidden="true" className="charkha-floor absolute inset-x-0 bottom-0 h-[17%]" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/toran.webp" alt="" width={1400} height={376} className="absolute left-1/2 top-0 hidden h-auto w-[104%] max-w-none -translate-x-1/2 lg:block" />
        <div className="absolute bottom-[6%] left-1/2 aspect-[1115/801] h-[84%] -translate-x-1/2 sm:h-[86%] lg:bottom-[8%] lg:h-auto lg:w-[min(90%,92svh)]">
          <span aria-hidden="true" className="charkha-orb absolute left-[33%] top-[46%] aspect-square w-[63%] -translate-x-1/2 -translate-y-1/2 rounded-full" />
          <span aria-hidden="true" className="absolute inset-x-[14%] bottom-[-1%] h-[13%] -rotate-2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(20_10_40/.42),transparent)]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={still} src="/art/charkha.webp" alt="" width={1115} height={801} className="absolute inset-0 h-full w-full" />
          <canvas ref={cv} aria-hidden="true" className="absolute inset-0 h-full w-full opacity-0" />
          <button ref={btn} type="button" aria-label={t('spin')} title={t('spin')} className="absolute left-0 top-0 h-[86%] w-[62%] cursor-grab touch-pan-y select-none rounded-full active:cursor-grabbing" />
        </div>
      </div>
      <svg ref={svg} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 h-full w-full" fill="none" strokeLinecap="round">
        <path ref={yarn} stroke="#A84D00" strokeWidth="4" /><path ref={twist} stroke="#FFA447" strokeWidth="2.6" strokeDasharray="7 2.5" />
      </svg>
    </>
  );
}
