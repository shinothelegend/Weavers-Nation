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

export function buildPattern(phrases: Phrase[], cols: number, rows: number, narrow: boolean, ctaRows: number) {
  const cv = document.createElement('canvas');
  cv.width = cols; cv.height = rows * phrases.length;
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  g.fillStyle = WHITE; g.fillRect(0, 0, cv.width, cv.height);
  const e = edge(cols), motif = document.createElement('canvas');
  motif.width = cv.width; motif.height = cv.height;

  phrases.forEach((ph, n) => {
    // Canvas y runs down and weaving runs up, so the first phrase sits at the bottom of the sheet.
    const top = rows * (phrases.length - 1 - n);
    g.save(); g.translate(0, top); g.beginPath(); g.rect(0, 0, cols, rows); g.clip();
    const bandH = Math.max(11, Math.round(rows * 0.075));
    const lines = narrow ? ph.narrow : ph.wide;
    const area = { top: bandH + 4, h: rows - bandH - 4 - ctaRows };
    let size = area.h / (lines.length * 1.02);
    const fit = (s: number) => { g.font = `${ph.font.replace('$', String(Math.round(s)))}`; return Math.max(...lines.map((l) => g.measureText(l).width)); };
    const maxW = cols - 2 * e - Math.max(10, cols * 0.09);
    size = Math.min(size, (size * maxW) / fit(size));
    fit(size);
    const lh = size * 1.0, total = lh * lines.length;
    const boxes: [number, number, number, number][] = [];
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    // buttis first, so letters always win
    const step = Math.max(17, Math.round(cols / (narrow ? 8 : 20)));
    const y0 = area.top + (area.h - total) / 2;
    lines.forEach((l, k) => { const w = g.measureText(l).width; boxes.push([cols / 2 - w / 2 - 7, y0 + k * lh - 4, w + 14, lh + 8]); });
    for (let r = 0, y = area.top + 8; y < rows - 6; y += Math.round(step * 0.62), r++)
      for (let x = e * 2 + (r % 2 ? step / 2 : 0) + 4; x < cols - e * 2; x += step)
        if (!boxes.some(([bx, by, bw, bh]) => x > bx - 4 && x < bx + bw + 4 && y > by && y < by + bh)) flower(g, Math.round(x), Math.round(y), (r + Math.round(x / step)) % 2 ? LEAF : SAF, ZARI);
    g.fillStyle = NAVY; g.strokeStyle = NAVY; g.lineJoin = 'round'; g.lineWidth = Math.min(1.4, size / 60);
    lines.forEach((l, k) => { const y = y0 + k * lh + size * 0.76; g.strokeText(l, cols / 2, y); g.fillText(l, cols / 2, y); });
    const looks: [string, string, string][] = [[NAVY, WHITE, SAF], [RED, WHITE, NAVY], [LEAF, WHITE, SAF]];
    pallu(g, cols, 0, bandH, ...looks[n % 3]);
    g.restore();
  });
  selvedges(g, cols, cv.height);

  const img = g.getImageData(0, 0, cols, cv.height), d = img.data;
  const ground = [0xfb, 0xf8, 0xf0];
  for (let i = 0; i < d.length; i += 4) {
    const plain = Math.abs(d[i] - ground[0]) + Math.abs(d[i + 1] - ground[1]) + Math.abs(d[i + 2] - ground[2]) < 150;
    if (plain) { d[i] = ground[0]; d[i + 1] = ground[1]; d[i + 2] = ground[2]; }
    d[i + 3] = plain ? 128 : 255;
  }
  // Flip so row 0 is the first pick woven.
  const out = new Uint8Array(d.length), line = cols * 4;
  for (let y = 0; y < cv.height; y++) out.set(d.subarray(y * line, (y + 1) * line), (cv.height - 1 - y) * line);

  const warp = new Uint8Array(cols * 4);
  const hex = (h: string) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  for (let x = 0; x < cols; x++) warp.set([...hex(x < e ? SAF : x >= cols - e ? LEAF : '#F6F1E6'), 255], x * 4);
  return { data: out, warp, cols, rows: cv.height };
}
