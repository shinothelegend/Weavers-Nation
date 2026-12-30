'use client';
import { useEffect, useRef, type MutableRefObject, type RefObject } from 'react';
import { useLang } from '@/i18n/client';

/** What the wheel and the loom tell each other. */
export interface Link { spin: number; weaving: boolean; paused: boolean; fell: number; wake: () => void; spun: () => void }
export const WEAVE = 46;                  // degrees a second at which the loom runs at its normal pace
const IDLE = 15, PUSH = 300, FASTEST = 620;
const FRAMES = 24, COLS = 6, STEP = 45 / FRAMES;   // the wheel looks the same every 45 degrees, so 24 pictures cover it
// Measured by art/render_props.py. TIP is a fraction of the whole picture, HUB a fraction of the wheel canvas.
const TIP = { x: 0.9725, y: 0.686 }, HUB = { x: 0.4973, y: 0.4956 };
// Where the wheel's own right (X) and up (Z) point on screen. A small turn of the wheel is I cos + K sin.
const X = [0.99897, -0.04546], Z = [-0.01512, -0.98788], DET = X[0] * Z[1] - Z[0] * X[1];
const K = [(-Z[0] * Z[1] - X[0] * X[1]) / DET, (Z[0] * Z[0] + X[0] * X[0]) / DET, (-Z[1] * Z[1] - X[1] * X[1]) / DET, (Z[1] * Z[0] + X[1] * X[0]) / DET];

/**
 * The spinning wheel beside the loom: a rendered stand, the wheel on a canvas, and the post in front of it.
 * Each screen refresh takes the nearest wheel picture (at most 1 degree away) and turns it the rest of the way in the
 * wheel's own tilted plane, so motion is as smooth as the screen allows while the light stays put.
 * Drag or tap to spin it; the yarn runs from its spindle to the cloth and the loom keeps pace.
 */
export function Charkha({ link, hero, loom }: { link: MutableRefObject<Link>; hero: RefObject<HTMLElement>; loom: RefObject<HTMLElement> }) {
  const { t } = useLang();
  const btn = useRef<HTMLButtonElement>(null), cv = useRef<HTMLCanvasElement>(null), scene = useRef<HTMLDivElement>(null);
  const yarn = useRef<SVGPathElement>(null), twist = useRef<SVGPathElement>(null), svg = useRef<SVGSVGElement>(null);

  useEffect(() => {
    // Held for the life of the effect: React clears refs a moment before cleanup runs, and a frame can land in between.
    const b = btn.current!, c = cv.current!, box_ = scene.current!, g = c.getContext('2d')!, L = link.current;
    const heroEl = hero.current!, loomEl = loom.current!, svgEl = svg.current!, yarnEl = yarn.current!, twistEl = twist.current!;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let sheet: ImageBitmap | null = null; const load = new AbortController();
    let turn = 0, shown = NaN, last = 0, raf = 0, seen = true, dead = false, clock = 0;
    let held: { a: number; at: number; moved: number } | null = null, skipClick = false;
    let box = { left: 0, tipX: 0, tipY: 0, endX: 0, loomTop: 0, side: true };

    const measure = () => {
      if (!c.isConnected) return;
      const h = heroEl.getBoundingClientRect(), r = box_.getBoundingClientRect(), w = c.getBoundingClientRect(), l = loomEl.getBoundingClientRect();
      const k = Math.min(devicePixelRatio || 1, 2), W = Math.round(w.width * k), H = Math.round(w.height * k);
      if (W !== c.width || H !== c.height) { c.width = W; c.height = H; g.imageSmoothingQuality = 'high'; shown = NaN; }
      const side = l.left > r.left + 40;
      const tipX = r.left - h.left + r.width * TIP.x, endX = side ? l.left - h.left + 5 : l.right - h.left - 5;
      // Only the strip the yarn crosses is repainted, not the whole hero.
      const left = Math.floor(Math.min(tipX, endX) - 14), wide = Math.ceil(Math.abs(tipX - endX) + 28);
      box = { left, tipX, tipY: r.top - h.top + r.height * TIP.y, endX, loomTop: l.top - h.top, side };
      Object.assign(svgEl.style, { left: `${left}px`, width: `${wide}px` });
      svgEl.setAttribute('viewBox', `${left} 0 ${wide} ${h.height}`);
    };
    const draw = () => {
      if (sheet && turn !== shown) {
        const near = Math.round(turn / STEP), rest = ((turn - near * STEP) * Math.PI) / 180, cos = Math.cos(rest), sin = Math.sin(rest);
        const W = c.width, H = c.height, hx = W * HUB.x, hy = H * HUB.y;
        const a = cos + K[0] * sin, c_ = K[1] * sin, b_ = K[2] * sin, d_ = cos + K[3] * sin;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
        g.setTransform(a, b_, c_, d_, hx - a * hx - c_ * hy, hy - b_ * hx - d_ * hy);
        const f = ((near % FRAMES) + FRAMES) % FRAMES, sw = sheet.width / COLS, sh = sheet.height / (FRAMES / COLS);
        g.drawImage(sheet, (f % COLS) * sw, Math.floor(f / COLS) * sh, sw, sh, 0, 0, W, H); shown = turn;
      }
      const { tipX: x, tipY: y, endX: ex, side } = box, ey = box.loomTop + L.fell;
      const slack = L.weaving ? 12 : 30, buzz = Math.sin(clock * 26) * Math.min(3, Math.abs(L.spin) / 60);
      const mx = side ? (x + ex) / 2 : ex + 4, my = side ? Math.max(y, ey) * 0.5 + Math.min(y, ey) * 0.5 + slack + buzz : (y + ey) / 2;
      const d = `M${x.toFixed(1)} ${y.toFixed(1)}Q${(mx + (side ? 0 : buzz)).toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
      yarnEl.setAttribute('d', d); twistEl.setAttribute('d', d);
      twistEl.style.strokeDashoffset = String(-(turn * 0.55) % 900);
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

    const ro = new ResizeObserver(() => { measure(); draw(); wake(); }); ro.observe(heroEl); ro.observe(c);
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }); io.observe(heroEl);
    const vis = () => wake(); document.addEventListener('visibilitychange', vis);
    measure(); draw(); wake();
    // Decoding from a blob happens off the main thread, so a large sheet never freezes the page.
    fetch('/art/charkha-wheel.webp', { signal: load.signal }).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); }).then((b_) => createImageBitmap(b_)).then((bmp) => {
      if (dead) { bmp.close(); return; }
      sheet = bmp; shown = NaN; draw(); box_.dataset.live = '';
    }).catch(() => { /* the still picture stays */ });
    return () => { dead = true; load.abort(); sheet?.close(); cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', vis); on.forEach(([k, f]) => b.removeEventListener(k, f)); L.wake = () => {}; };
  }, [link, hero, loom]);

  return (
    <>
      <div className="charkha-room relative order-2 h-[248px] overflow-hidden sm:h-[380px] lg:order-1 lg:h-auto">
        <div aria-hidden="true" className="jharokha charkha-sky absolute bottom-[17%] left-1/2 top-[7%] w-[94%] -translate-x-1/2 sm:w-[66%] lg:top-[12%] lg:w-[93%] lg:max-w-[780px]" />
        <div aria-hidden="true" className="charkha-floor absolute inset-x-0 bottom-0 h-[17%]" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/toran.webp" alt="" width={1400} height={376} className="absolute left-1/2 top-0 hidden h-auto w-[104%] max-w-none -translate-x-1/2 lg:block" />
        <div ref={scene} className="charkha absolute bottom-[6%] left-1/2 aspect-[1115/801] h-[84%] -translate-x-1/2 sm:h-[86%] lg:bottom-[8%] lg:h-auto lg:w-[min(90%,92svh)]">
          <span aria-hidden="true" className="charkha-orb absolute left-[33%] top-[46%] aspect-square w-[63%] -translate-x-1/2 -translate-y-1/2 rounded-full" />
          <span aria-hidden="true" className="absolute inset-x-[14%] bottom-[-1%] h-[13%] -rotate-2 rounded-[50%] bg-[radial-gradient(closest-side,rgb(20_10_40/.42),transparent)]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art/charkha.webp" alt="" width={1115} height={801} className="whole absolute inset-0 h-full w-full" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art/charkha-stand.webp" alt="" width={1115} height={801} className="part absolute inset-0 h-full w-full" />
          <canvas ref={cv} aria-hidden="true" className="part absolute left-[-1.775%] top-[-1.911%] h-[89.17%] w-[65.68%]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art/charkha-front.webp" alt="" width={1115} height={801} className="part absolute inset-0 h-full w-full" />
          <button ref={btn} type="button" aria-label={t('spin')} title={t('spin')} className="absolute left-0 top-0 h-[86%] w-[62%] cursor-grab touch-pan-y select-none rounded-full active:cursor-grabbing" />
        </div>
      </div>
      <svg ref={svg} aria-hidden="true" className="pointer-events-none absolute top-0 z-10 h-full" fill="none" strokeLinecap="round">
        <path ref={yarn} stroke="#A84D00" strokeWidth="4" /><path ref={twist} stroke="#FFA447" strokeWidth="2.6" strokeDasharray="7 2.5" />
      </svg>
    </>
  );
}
