/** Image treatments a maker needs: crop to the piece, tone steps, and a traceable outline. */
const cache = new Map();
export function loadImage(src) {
  if (!cache.has(src)) {
    cache.set(src, new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => { cache.delete(src); no(new Error('image')); };
      i.src = src;
    }));
  }
  return cache.get(src);
}
/** Box blur with running sums, walked row by row in both directions so it stays quick on a phone. */
function blur(a, w, h, r) {
  const t = new Float32Array(a.length), out = new Float32Array(a.length), n = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) {
    const o = y * w, last = o + w - 1;
    let s = 0;
    for (let i = -r; i <= r; i++) s += a[Math.min(last, Math.max(o, o + i))];
    for (let x = 0; x < w; x++) {
      const p = o + x;
      t[p] = s * n;
      s += a[p + r + 1 > last ? last : p + r + 1] - a[p - r < o ? o : p - r];
    }
  }
  const sum = new Float32Array(w), row = (y) => Math.min(h - 1, Math.max(0, y)) * w;
  for (let i = -r; i <= r; i++) { const o = row(i); for (let x = 0; x < w; x++) sum[x] += t[o + x]; }
  for (let y = 0; y < h; y++) {
    const o = y * w, add = row(y + r + 1), sub = row(y - r);
    for (let x = 0; x < w; x++) { out[o + x] = sum[x] * n; sum[x] += t[add + x] - t[sub + x]; }
  }
  return out;
}

const FINE = 32; // edge strength and tone are kept in 1/32 steps, up to 255

/**
 * The slow part, done once per picture: crop it and measure its edges or tones.
 * paint() then redraws from those measurements, fast enough to follow a slider.
 */
export async function prepare(work, { mode = 'color', crop = true, mirror = false, max = 1300 } = {}) {
  const img = await loadImage(work.image);
  const pad = work.isolated ? 0.012 : 0;
  let [bx, by, bw, bh] = crop ? work.box : [0, 0, 1, 1];
  if (crop && pad) { const x2 = Math.min(1, bx + bw + pad), y2 = Math.min(1, by + bh + pad); bx = Math.max(0, bx - pad); by = Math.max(0, by - pad); bw = x2 - bx; bh = y2 - by; }
  const sw = bw * img.naturalWidth, sh = bh * img.naturalHeight, k = Math.min(1, max / Math.max(sw, sh));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(sw * k)); canvas.height = Math.max(1, Math.round(sh * k));
  const ctx = canvas.getContext('2d', { willReadFrequently: mode !== 'color' });
  if (mirror) { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
  ctx.drawImage(img, bx * img.naturalWidth, by * img.naturalHeight, sw, sh, 0, 0, canvas.width, canvas.height);
  if (mode === 'color') return { canvas, paint() {} };
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const w = canvas.width, h = canvas.height, size = w * h, id = ctx.getImageData(0, 0, w, h), d = id.data;
  const level = new Uint16Array(size), lut = new Uint32Array(256 * FINE), px = new Uint32Array(d.buffer);
  let lo = 0, hi = 255;
  if (mode === 'values') {
    let g = new Float32Array(size);
    for (let i = 0, q = 0; i < size; i++, q += 4) g[i] = 0.3 * d[q] + 0.59 * d[q + 1] + 0.11 * d[q + 2];
    g = blur(g, w, h, Math.max(1, Math.round(w / 450)));
    const seen = new Uint32Array(lut.length);
    for (let i = 0; i < size; i++) { level[i] = Math.max(0, g[i] * FINE); seen[level[i]]++; }
    const at = (part) => { let n = 0, i = 0; while (i < seen.length - 1 && (n += seen[i]) <= size * part) i++; return i / FINE; };
    lo = at(0.02); hi = at(0.98);
  } else {
    // Difference of blurs on each channel keeps edges between colors of equal darkness.
    const r = Math.max(1, Math.round(Math.max(w, h) / 900)), s = new Float32Array(size);
    for (let ch = 0; ch < 3; ch++) {
      for (let i = 0, q = ch; i < size; i++, q += 4) s[i] = d[q];
      const a = blur(blur(s, w, h, r), w, h, r), b = blur(blur(a, w, h, r * 3), w, h, r * 2);
      for (let i = 0; i < size; i++) { const v = (b[i] - a[i]) * FINE; if (v > level[i]) level[i] = v; }
    }
  }
  return {
    canvas,
    /** detail: how faint an edge still counts. dark: how strongly the edges that count are inked. */
    paint({ steps = 4, detail = 5, dark = 5 } = {}) {
      const from = 23 - detail * 2, reach = 7 * 2 ** ((5 - dark) / 2);
      for (let i = 0; i < lut.length; i++) {
        const x = i / FINE;
        const v = mode === 'values'
          ? Math.round(28 + (Math.floor(Math.min(0.9999, Math.max(0, (x - lo) / (hi - lo || 1))) * steps) / (steps - 1)) * 220)
          : Math.round(255 - 235 * Math.min(1, Math.max(0, (x - from) / reach)));
        lut[i] = (0xff000000 | (v << 16) | (v << 8) | v) >>> 0;
      }
      for (let i = 0; i < size; i++) px[i] = lut[level[i]];
      ctx.putImageData(id, 0, 0);
    },
  };
}

export async function render(work, opts = {}) {
  const p = await prepare(work, opts);
  p.paint(opts);
  return p.canvas;
}

export function inches(v) {
  const s = Math.round(v * 16), whole = Math.floor(s / 16);
  let n = s % 16, d = 16;
  if (!n) return `${whole}"`;
  while (n % 2 === 0) { n /= 2; d /= 2; }
  return `${whole ? `${whole} ` : ''}${n}/${d}"`;
}
