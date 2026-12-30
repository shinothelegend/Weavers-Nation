'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { CloudRain, CloudSun, Pause, Play } from 'lucide-react';
import { useLang } from '@/i18n/client';
import { useTheme } from '@/components/ui/Theme';
import { Charkha, WEAVE, type Link as Yarn } from './Charkha';
import { buildPattern, type Phrase } from './pattern';
import { CLOTH, GLASS, VERT } from './shaders';

const PASSES = 14;        // shuttle passes for one phrase
const PASS = 0.3;         // seconds for one pass
const HOLD = 5;           // seconds a finished phrase stays up
const ease = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

export function LoomHero() {
  const { t, lang } = useLang();
  const { theme } = useTheme();
  const hero = useRef<HTMLElement>(null);
  const link = useRef<Yarn>({ spin: 0, weaving: true, paused: false, fell: 300, wake: () => {}, spun: () => {} });
  const root = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), shuttle = useRef<HTMLImageElement>(null);
  const [live, setLive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [rain, setRain] = useState(false);
  const ctl = useRef({ paused: false, rain: false, wake: () => {}, dye: () => {} });
  ctl.current.paused = paused; ctl.current.rain = rain;
  link.current.paused = paused;
  useEffect(() => { ctl.current.wake(); link.current.wake(); }, [paused, rain]);
  useEffect(() => { ctl.current.dye(); }, [theme]);

  useEffect(() => {
    // Held for the life of the effect: React clears refs a moment before cleanup runs, and a frame can land in between.
    const el = root.current!, canvas = cv.current!, im = shuttle.current!;
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) { link.current.weaving = false; link.current.fell = canvas.clientHeight / 2; return; }
    let dead = false, stop = () => {};
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) setPaused(true);
    const font = '700 $px "Google Sans Variable"';
    const all: Phrase[] = [
      { lang: 'en', wide: ['Woven by hand'], narrow: ['Woven', 'by hand'], font },
      { lang: 'hi', wide: ['हाथ से बुना'], narrow: ['हाथ से', 'बुना'], font },
      { lang: 'te', wide: ['చేతితో నేసినది'], narrow: ['చేతితో', 'నేసినది'], font },
    ];
    const first = all.findIndex((p) => p.lang === lang);
    const phrases = [...all.slice(first), ...all.slice(0, first)];

    Promise.all(phrases.map((p) => document.fonts.load(p.font.replace('$', '80'), p.wide[0]))).catch(() => {}).then(() => { if (!dead) stop = run(); });

    function program(fs: string) {
      const p = gl!.createProgram()!;
      for (const [type, src] of [[gl!.VERTEX_SHADER, VERT], [gl!.FRAGMENT_SHADER, fs]] as const) {
        const s = gl!.createShader(type)!;
        gl!.shaderSource(s, src); gl!.compileShader(s); gl!.attachShader(p, s);
        if (!gl!.getShaderParameter(s, gl!.COMPILE_STATUS)) throw new Error(gl!.getShaderInfoLog(s) || 'shader');
      }
      gl!.bindAttribLocation(p, 0, 'a'); gl!.linkProgram(p);
      const cache: Record<string, WebGLUniformLocation | null> = {};
      return { p, u: (n: string) => (cache[n] ??= gl!.getUniformLocation(p, n)) };
    }

    function run() {
      const g = gl!;
      let cloth: ReturnType<typeof program>, glass: ReturnType<typeof program>;
      try { cloth = program(CLOTH); glass = program(GLASS); } catch (e) { console.error('Loom shader failed; showing the still hero.', e); return () => {}; }
      const quad = g.createBuffer();
      g.bindBuffer(g.ARRAY_BUFFER, quad); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
      g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
      const tex = (filter: number) => { const x = g.createTexture()!; g.bindTexture(g.TEXTURE_2D, x); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, filter], [g.TEXTURE_MAG_FILTER, filter], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, v); return x; };
      const patT = tex(g.NEAREST), warpT = tex(g.NEAREST), sceneT = tex(g.LINEAR), fbo = g.createFramebuffer();

      let W = 0, H = 0, w = 0, h = 0, dpr = 1, cell = 3, N = 10, R = 140, offX = 0, size = [1, 1], rects: number[] = new Array(16).fill(0), shW = 200, dark = 0;
      const buttons = Array.from(el.querySelectorAll<HTMLElement>('[data-glass]'));
      const layout = () => {
        w = el.clientWidth; h = el.clientHeight;
        const real = window.devicePixelRatio || 1;
        dpr = real > 2 ? real / 2 : real;
        W = canvas.width = Math.round(w * dpr); H = canvas.height = Math.round(h * dpr);
        const narrow = w < 720, stack = narrow || w / h < 1.45, night = document.documentElement.dataset.theme === 'dark';
        cell = Math.max(2, Math.round((narrow ? 2 : w > 1700 ? 4 : 3) * dpr));
        const cols = Math.ceil(W / cell);
        offX = Math.floor((W - cols * cell) / 2);
        const head = (narrow ? 96 : 118) * dpr;                       // bare warp, reed and shuttle live here
        N = Math.max(4, Math.floor((H - head) / cell / PASSES)); R = N * PASSES;
        const box = el.getBoundingClientRect();
        const lowest = Math.max(0, ...buttons.map((b) => box.bottom - b.getBoundingClientRect().top));
        const pt = buildPattern(phrases, cols, R, narrow, Math.round(((lowest + 14) * dpr) / cell), stack, night);
        dark = night ? 1 : 0; size = [pt.cols, pt.rows];
        g.pixelStorei(g.UNPACK_ALIGNMENT, 1);
        g.bindTexture(g.TEXTURE_2D, patT); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, pt.cols, pt.rows, 0, g.RGBA, g.UNSIGNED_BYTE, pt.data);
        g.bindTexture(g.TEXTURE_2D, warpT); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, pt.cols, 1, 0, g.RGBA, g.UNSIGNED_BYTE, pt.warp);
        g.bindTexture(g.TEXTURE_2D, sceneT); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, W, H, 0, g.RGBA, g.UNSIGNED_BYTE, null);
        g.bindFramebuffer(g.FRAMEBUFFER, fbo); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, sceneT, 0);
        rects = new Array(16).fill(0);
        buttons.forEach((b, i) => { const r = b.getBoundingClientRect(); rects.splice(i * 8, 4, r.left - box.left + r.width / 2, h - (r.top - box.top + r.height / 2), r.width / 2, r.height / 2); });
        shW = im.offsetWidth;
      };

      let picks = still ? PASSES : 5, hold = 0, wet = 0, clock = 0, last = 0, raf = 0, timer = 0, seen = true, contact = [0, 0, 0, 0], press = 0, glow = 0, target = 0;
      const draw = () => {
        const band = Math.floor(picks + 1e-6), f = picks - band, resting = f < 1e-4;
        const cross = ease(clamp01(f / 0.68)), take = ease(clamp01((f - 0.72) / 0.28));
        const S = N * (band + take), dir = band % 2 ? -1 : 1;
        const fell = Math.min(S, R) * cell;
        const half = (shW / 2) * dpr, travel = W + half * 2.2;
        const at = resting ? 0 : cross;
        // At rest the shuttle waits half out of the selvedge it last reached.
        const restX = dir > 0 ? half * 0.35 : W - half * 0.35;
        const sx = resting ? restX : dir > 0 ? -half * 1.1 + at * travel : W + half * 1.1 - at * travel;
        const sy = fell + N * cell * 0.5 + (resting ? 6 * dpr : 0);
        const lift = 1 - Math.sin(clamp01((f - 0.66) / 0.34) * Math.PI);
        const reed = fell + N * cell * (resting ? 1 : 1) + (6 + 26 * (resting ? 1 : lift)) * dpr;

        g.viewport(0, 0, W, H);
        g.bindFramebuffer(g.FRAMEBUFFER, fbo); g.useProgram(cloth.p);
        g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, patT); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, warpT);
        const u = cloth.u;
        g.uniform1i(u('pat'), 0); g.uniform1i(u('warp'), 1); g.uniform2f(u('res'), W, H); g.uniform2i(u('size'), size[0], size[1]);
        const f1: Record<string, number> = { cell, offX, S, fell, band, N, sx: resting ? (dir > 0 ? -1e4 : 1e5) : sx, dir, reed, shed: band % 2, dpr, rain: wet, clock };
        for (const k in f1) g.uniform1f(u(k), f1[k]);
        g.uniform4f(u('shuttle'), sx, sy, half, half * 0.3);
        g.drawArrays(g.TRIANGLES, 0, 3);

        // Dry weather: copy the cloth across and run the glass only where the buttons are. Rain needs the whole picture.
        const dry = wet === 0;
        if (dry) { g.bindFramebuffer(g.READ_FRAMEBUFFER, fbo); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, null); g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.COLOR_BUFFER_BIT, g.NEAREST); }
        g.bindFramebuffer(g.FRAMEBUFFER, null); g.useProgram(glass.p);
        g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, sceneT);
        const q = glass.u;
        g.uniform1i(q('scene'), 0); g.uniform4fv(q('glassRects[0]'), rects); g.uniform4f(q('glassContact'), contact[0], contact[1], glow > 0.01 ? contact[2] : 0, press);
        g.uniform2f(q('glassViewport'), w, h); g.uniform1f(q('clock'), clock); g.uniform1f(q('night'), dark); g.uniform4f(q('seasonMix'), wet, 0, 0, 0);
        if (dry) {
          g.enable(g.SCISSOR_TEST);
          buttons.forEach((_, n) => { const [cx, cy, hw, hh] = rects.slice(n * 8, n * 8 + 4); g.scissor(Math.floor((cx - hw - 2) * dpr), Math.floor((cy - hh - 2) * dpr), Math.ceil((hw * 2 + 4) * dpr), Math.ceil((hh * 2 + 4) * dpr)); g.drawArrays(g.TRIANGLES, 0, 3); });
          g.disable(g.SCISSOR_TEST);
        } else g.drawArrays(g.TRIANGLES, 0, 3);
        link.current.fell = h - (fell + (resting ? 0 : N * cell * 0.5)) / dpr;
        im.style.transform = `translate3d(${sx / dpr - shW / 2}px, ${h - sy / dpr - im.offsetHeight / 2}px, 0) scaleX(${dir})`;
      };

      const tick = (now: number) => {
        raf = 0;
        const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
        const c = ctl.current;
        const wantWet = c.rain ? 1 : 0;
        wet += (wantWet - wet) * Math.min(1, dt * 1.6); if (Math.abs(wantWet - wet) < 0.004) wet = wantWet;
        press += (target - press) * Math.min(1, dt * 14); if (Math.abs(target - press) < 0.01) press = target;
        if (wet > 0) clock += dt;
        const done = Math.abs(picks % PASSES) < 1e-6 && picks > 0;
        const pace = Math.min(3.6, Math.max(0.3, Math.abs(link.current.spin) / WEAVE));   // the wheel sets the pace
        if (!c.paused) {
          if (done && hold < HOLD) hold += dt;
          else { hold = 0; const next = picks + (dt * pace) / PASS, edgeAt = (Math.floor(picks / PASSES + 1e-6) + 1) * PASSES; picks = next >= edgeAt ? edgeAt : next; if (picks >= PASSES * phrases.length * 2) picks -= PASSES * phrases.length; }
        }
        draw();
        const weaving = !c.paused && !(Math.abs(picks % PASSES) < 1e-6 && picks > 0);
        link.current.weaving = weaving;
        if (weaving || wet > 0 || press !== target) { if (seen && !document.hidden) raf = requestAnimationFrame(tick); }
        else if (!c.paused) { clearTimeout(timer); timer = window.setTimeout(() => { hold = HOLD; wake(); }, Math.max(0, HOLD - hold) * 1000); }
      };
      const wake = () => { clearTimeout(timer); if (!raf && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };
      ctl.current.wake = wake;
      ctl.current.dye = () => { layout(); draw(); wake(); };
      link.current.spun = () => { if (!ctl.current.paused) { hold = HOLD; wake(); } };

      layout(); draw(); setLive(true); wake();

      let rz = 0, lw = el.clientWidth, lh = el.clientHeight;
      const ro = new ResizeObserver(() => { if (el.clientWidth === lw && Math.abs(el.clientHeight - lh) < 90) return; clearTimeout(rz); rz = window.setTimeout(() => { lw = el.clientWidth; lh = el.clientHeight; layout(); draw(); wake(); }, 120); });
      ro.observe(el);
      const io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; if (seen) wake(); });
      io.observe(el);
      const vis = () => { if (!document.hidden) wake(); };
      document.addEventListener('visibilitychange', vis);
      const lost = (e: Event) => { e.preventDefault(); setLive(false); };
      canvas.addEventListener('webglcontextlost', lost);

      const off: (() => void)[] = [];
      buttons.forEach((b, i) => {
        const move = (e: PointerEvent) => { const r = b.getBoundingClientRect(); contact = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height, i * 2 + 1, 0]; glow = 1; if (!raf) wake(); };
        const down = (e: PointerEvent) => { move(e); target = 1; wake(); };
        const up = () => { target = 0; wake(); };
        const leave = () => { target = 0; glow = 0; wake(); };
        const on: [string, any][] = [['pointermove', move], ['pointerdown', down], ['pointerup', up], ['pointerleave', leave], ['pointercancel', leave]];
        on.forEach(([k, fn]) => b.addEventListener(k, fn)); off.push(() => on.forEach(([k, fn]) => b.removeEventListener(k, fn)));
      });
      return () => {
        cancelAnimationFrame(raf); clearTimeout(timer); clearTimeout(rz); ro.disconnect(); io.disconnect(); off.forEach((x) => x());
        document.removeEventListener('visibilitychange', vis); canvas.removeEventListener('webglcontextlost', lost);
        [patT, warpT, sceneT].forEach((x) => g.deleteTexture(x)); g.deleteFramebuffer(fbo); g.deleteBuffer(quad); g.deleteProgram(cloth.p); g.deleteProgram(glass.p);
        ctl.current.wake = ctl.current.dye = link.current.spun = () => {};
      };
    }
    return () => { dead = true; stop(); setLive(false); };
  }, [lang]);

  const pill = 'inline-flex min-h-[52px] items-center justify-center rounded-full px-6 text-center text-[1.05rem] font-bold leading-tight sm:min-h-[54px] sm:px-8 sm:text-[1.12rem]';
  return (
    <section ref={hero} className="relative flex flex-col overflow-hidden lg:grid lg:h-[calc(100svh-84px)] lg:min-h-[540px] lg:grid-cols-[minmax(0,39fr)_minmax(0,61fr)]">
      <Charkha link={link} hero={hero} loom={root} />
      <div ref={root} className="relative order-1 h-[calc(100svh-376px)] min-h-[410px] overflow-hidden bg-khadi sm:h-[56svh] lg:order-2 lg:h-full">
      <canvas ref={cv} aria-hidden="true" className={`absolute inset-0 h-full w-full transition-opacity duration-300 ${live ? 'opacity-100' : 'opacity-0'}`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={shuttle} src="/art/shuttle.webp" alt="" width={760} height={228} className={`pointer-events-none absolute left-0 top-0 h-auto w-[170px] max-w-none sm:w-[270px] ${live ? '' : 'opacity-0'}`} />
      <h1 className={`absolute inset-x-6 top-[30%] text-center font-display text-[17vw] leading-none text-navy lg:text-[8vw] ${live ? 'opacity-0' : ''}`}>{t('heroTitle')}</h1>
      <div className="absolute inset-x-0 bottom-6 flex flex-col items-center justify-center gap-2.5 px-5 sm:bottom-10 sm:flex-row sm:gap-5">
        <Link data-glass href="/products" className={`${pill} w-full max-w-[280px] text-ink sm:w-auto ${live ? '' : 'bg-saffron'}`}>{t('heroShop')}</Link>
        <Link data-glass href="/weavers" className={`${pill} w-full max-w-[280px] text-navy sm:w-auto ${live ? '' : 'bg-card shadow-lift'}`}>{t('heroMeet')}</Link>
      </div>
      {live && (
        <div className="absolute right-3 top-3 flex gap-2 sm:right-5">
          <button type="button" aria-pressed={rain} onClick={() => setRain(!rain)} title={t(rain ? 'rainOff' : 'rainOn')} aria-label={t(rain ? 'rainOff' : 'rainOn')} className="grid h-11 w-11 place-items-center rounded-full bg-card text-navy shadow-lift hover:bg-navy-tint">
            {rain ? <CloudSun size={20} /> : <CloudRain size={20} />}
          </button>
          <button type="button" onClick={() => setPaused(!paused)} title={t(paused ? 'play' : 'pause')} aria-label={t(paused ? 'play' : 'pause')} className="grid h-11 w-11 place-items-center rounded-full bg-card text-navy shadow-lift hover:bg-navy-tint">
            {paused ? <Play size={18} /> : <Pause size={18} />}
          </button>
        </div>
      )}
      </div>
    </section>
  );
}
