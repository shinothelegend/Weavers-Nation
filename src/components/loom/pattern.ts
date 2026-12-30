/* Draws what the loom will weave. One canvas pixel is one crossing of warp and weft. */
const SAF = '#F58220', LEAF = '#0E7A35', NAVY = '#17196B', WHITE = '#FBF8F0', ZARI = '#D3A02F', RED = '#B3192B';

export interface Phrase { wide: string[]; narrow: string[]; lang: string; font: string }

const px = (g: CanvasRenderingContext2D, c: string, x: number, y: number, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

function diamond(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, c: string) {
  for (let y = -r; y <= r; y++) px(g, c, cx - (r - Math.abs(y)), cy + y, (r - Math.abs(y)) * 2 + 1);
}
function flower(g: CanvasRenderingContext2D, cx: number, cy: number, a: string, b: string) {
  px(g, a, cx - 1, cy - 3, 3, 2); px(g, a, cx - 1, cy + 2, 3, 2); px(g, a, cx - 3, cy - 1, 2, 3); px(g, a, cx + 2, cy - 1, 2, 3); px(g, b, cx - 1, cy - 1, 3, 3);
}

/** Saffron selvedge on the left, green on the right, each climbing into the white body in temple steps. */
const edge = (cols: number) => Math.max(9, Math.round(Math.min(cols * 0.045, 24)));

function selvedges(g: CanvasRenderingContext2D, cols: number, rows: number) {
  const e = edge(cols), tooth = Math.round(e * 0.55), step = Math.max(8, Math.round(e * 0.9));
  const pitch = rows / Math.round(rows / step);
  for (const side of [0, 1]) {
    const c = side ? LEAF : SAF, at = (x: number, w: number) => (side ? cols - x - w : x);
    px(g, c, at(0, e), 0, e, rows);
    px(g, ZARI, at(Math.round(e * 0.18), 2), 0, Math.max(1, Math.round(e / 10)), rows);
    px(g, ZARI, at(Math.round(e * 0.74), 2), 0, Math.max(1, Math.round(e / 10)), rows);
    for (let k = 0; k * pitch < rows; k++) {
      const y0 = k * pitch;
      for (let y = 0; y < pitch; y++) {
        const w = Math.round((tooth * (1 - Math.abs(y / pitch - 0.5) * 2)) / 2) * 2;
        px(g, c, at(e, w), y0 + y, w, 1);
      }
      if (e > 12) diamond(g, side ? cols - 1 - Math.round(e * 0.46) : Math.round(e * 0.46), Math.round(y0 + pitch / 2), Math.round(e * 0.13), side ? WHITE : NAVY);
    }
  }
}

/** Day cloth is unbleached cotton with navy letters; night cloth is indigo with cotton letters. */
const DYE = { day: { ground: WHITE, letters: NAVY, leaf: LEAF, warp: '#F6F1E6', near: 150 }, night: { ground: '#20235F', letters: '#FBF8F0', leaf: '#3FAE6A', warp: '#343A8C', near: 60 } };

/** A pallu stripe between phrases: ikat diamonds held by zari lines. */
function pallu(g: CanvasRenderingContext2D, cols: number, y: number, h: number, ground: string, figure: string, dot: string) {
  const e = edge(cols), x0 = e, w = cols - 2 * e;
  px(g, ground, x0, y, w, h);
  px(g, ZARI, x0, y + 1, w, 1); px(g, ZARI, x0, y + h - 2, w, 1);
  const r = Math.max(3, Math.floor(h / 2) - 4), n = Math.max(4, Math.round(w / (r * 3.4)));
  for (let k = 0; k < n; k++) {
    const cx = Math.round(x0 + ((k + 0.5) * w) / n), cy = Math.round(y + h / 2);
    diamond(g, cx, cy, r, figure); diamond(g, cx, cy, Math.round(r * 0.45), dot);
  }
}

export function buildPattern(phrases: Phrase[], cols: number, rows: number, narrow: boolean, ctaRows: number, stack = narrow, night = false) {
  const dye = night ? DYE.night : DYE.day;
  const cv = document.createElement('canvas');
  cv.width = cols; cv.height = rows * phrases.length;
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = dye.ground; g.fillRect(0, 0, cv.width, cv.height);
  const e = edge(cols);

  phrases.forEach((ph, n) => {
    // Canvas y runs down and weaving runs up, so the first phrase sits at the bottom of the sheet.
    const top = rows * (phrases.length - 1 - n);
    g.save(); g.translate(0, top); g.beginPath(); g.rect(0, 0, cols, rows); g.clip();
    const bandH = Math.max(11, Math.round(rows * 0.075));
    const lines = stack ? ph.narrow : ph.wide;
    const area = { top: bandH + 4, h: rows - bandH - 4 - ctaRows };
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    // Fit the ink itself: Hindi and Telugu carry vowel signs far above and below the Latin line.
    const fit = (px_: number) => {
      g.font = ph.font.replace('$', String(Math.round(px_)));
      const ink = lines.map((l) => g.measureText(l)), gap = px_ * 0.16;
      return { ink, gap, w: Math.max(...ink.map((m) => m.width)), h: ink.reduce((a, m) => a + m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, gap * (lines.length - 1)) };
    };
    const maxW = cols - 2 * e - Math.max(10, cols * 0.09), trial = fit(100);
    const size = 100 * Math.min(maxW / trial.w, (area.h * 0.93) / trial.h);
    const { ink, gap, h: total } = fit(size);
    const boxes: [number, number, number, number][] = [];
    // buttis first, so letters always win
    const step = Math.max(17, Math.round(cols / (narrow ? 8 : cols < 330 ? 14 : 20)));
    const y0 = area.top + (area.h - total) / 2;
    const base: number[] = [];
    let y1 = y0;
    ink.forEach((m) => { const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent; base.push(y1 + m.actualBoundingBoxAscent); boxes.push([cols / 2 - m.width / 2 - 7, y1 - 6, m.width + 14, h + 12]); y1 += h + gap; });
    for (let r = 0, y = area.top + 8; y < rows - 6; y += Math.round(step * 0.62), r++)
      for (let x = e * 2 + (r % 2 ? step / 2 : 0) + 4; x < cols - e * 2; x += step)
        if (!boxes.some(([bx, by, bw, bh]) => x > bx - 4 && x < bx + bw + 4 && y > by && y < by + bh)) flower(g, Math.round(x), Math.round(y), (r + Math.round(x / step)) % 2 ? dye.leaf : SAF, ZARI);
    g.fillStyle = dye.letters; g.strokeStyle = dye.letters; g.lineJoin = 'round'; g.lineWidth = Math.min(1.4, size / 60);
    lines.forEach((l, k) => { const y = base[k]; g.strokeText(l, cols / 2, y); g.fillText(l, cols / 2, y); });
    const looks: [string, string, string][] = [night ? [SAF, WHITE, RED] : [NAVY, WHITE, SAF], [RED, WHITE, NAVY], [LEAF, WHITE, SAF]];
    pallu(g, cols, 0, bandH, ...looks[n % 3]);
    g.restore();
  });
  selvedges(g, cols, cv.height);

  const img = g.getImageData(0, 0, cols, cv.height), d = img.data;
  const hex = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const ground = hex(dye.ground);
  for (let i = 0; i < d.length; i += 4) {
    const plain = Math.abs(d[i] - ground[0]) + Math.abs(d[i + 1] - ground[1]) + Math.abs(d[i + 2] - ground[2]) < dye.near;
    if (plain) { d[i] = ground[0]; d[i + 1] = ground[1]; d[i + 2] = ground[2]; }
    d[i + 3] = plain ? 128 : 255;
  }
  // Flip so row 0 is the first pick woven.
  const out = new Uint8Array(d.length), line = cols * 4;
  for (let y = 0; y < cv.height; y++) out.set(d.subarray(y * line, (y + 1) * line), (cv.height - 1 - y) * line);

  const warp = new Uint8Array(cols * 4);
  for (let x = 0; x < cols; x++) warp.set([...hex(x < e ? SAF : x >= cols - e ? LEAF : dye.warp), 255], x * 4);
  return { data: out, warp, cols, rows: cv.height };
}
