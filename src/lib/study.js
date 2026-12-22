/** Image treatments a maker needs: crop to the piece, tone steps, and a traceable outline. */
const cache = new Map();
export function loadImage(src) {
  if (!cache.has(src)) {
    cache.set(src, new Promise((ok, no) => { 
      const attempt = (cors) => {
        const i = new Image();
        if (cors) i.crossOrigin = 'anonymous';
        i.onload = () => ok(i);
        i.onerror = () => { if (cors) attempt(false); else { cache.delete(src); no(new Error('image')); } };
        i.src = src;
      };
      attempt(/^https?:/.test(src));
    }));
  }
  return cache.get(src);
}
function blur(a, w, h, r) {
  const pass = (src, n, m, idx) => {
    const out = new Float32Array(src.length), d = 2 * r + 1;
    for (let j = 0; j < m; j++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += src[idx(Math.min(n - 1, Math.max(0, i)), j)];
      for (let i = 0; i < n; i++) {
        out[idx(i, j)] = s / d;
        s += src[idx(Math.min(n - 1, i + r + 1), j)] - src[idx(Math.max(0, i - r), j)];
      }
    }
    return out;
  };
  return pass(pass(a, w, h, (i, j) => j * w + i), h, w, (i, j) => i * w + j);
}
export async function render(work, { mode = 'color', crop = true, steps = 4, detail = 5, mirror = false, max = 1300 } = {}) {
  const img = await loadImage(work.image);
  const pad = work.isolated ? 0.012 : 0;
  let [bx, by, bw, bh] = crop ? work.box : [0, 0, 1, 1];
  if (crop && pad) { const x2 = Math.min(1, bx + bw + pad), y2 = Math.min(1, by + bh + pad); bx = Math.max(0, bx - pad); by = Math.max(0, by - pad); bw = x2 - bx; bh = y2 - by; }
  const sw = bw * img.naturalWidth, sh = bh * img.naturalHeight, k = Math.min(1, max / Math.max(sw, sh));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(sw * k)); c.height = Math.max(1, Math.round(sh * k));
  const ctx = c.getContext('2d', { willReadFrequently: mode !== 'color' });
  if (mirror) { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
  ctx.drawImage(img, bx * img.naturalWidth, by * img.naturalHeight, sw, sh, 0, 0, c.width, c.height);
  if (mode === 'color') return c;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const w = c.width, h = c.height, id = ctx.getImageData(0, 0, w, h), d = id.data;
  let g = new Float32Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
  if (mode === 'values') {
    g = blur(g, w, h, Math.max(1, Math.round(w / 450)));
    const sorted = Float32Array.from(g).sort(), lo = sorted[Math.floor(g.length * 0.02)], hi = sorted[Math.floor(g.length * 0.98)];
    for (let i = 0; i < g.length; i++) {
      const t = Math.min(0.9999, Math.max(0, (g[i] - lo) / (hi - lo || 1)));
      const v = Math.round(28 + (Math.floor(t * steps) / (steps - 1)) * 220);
      d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v;
    }
  } else {
    // Difference of blurs on each channel keeps edges between colors of equal darkness.
    const r = Math.max(1, Math.round(Math.max(w, h) / 900)), acc = new Float32Array(w * h);
    for (let ch = 0; ch < 3; ch++) {
      const s = new Float32Array(w * h);
      for (let i = 0; i < s.length; i++) s[i] = d[i * 4 + ch];
      const a = blur(blur(s, w, h, r), w, h, r), b = blur(blur(a, w, h, r * 3), w, h, r * 2);
      for (let i = 0; i < s.length; i++) acc[i] = Math.max(acc[i], b[i] - a[i]);
    }
    const t = 23 - detail * 2;
    for (let i = 0; i < acc.length; i++) {
      const v = Math.round(255 - 235 * Math.min(1, Math.max(0, (acc[i] - t) / 7)));
      d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v;
    }
  }
  ctx.putImageData(id, 0, 0);
  return c;
}
export function inches(v) {
  const s = Math.round(v * 16), whole = Math.floor(s / 16);
  let n = s % 16, d = 16;
  if (!n) return `${whole}"`;
  while (n % 2 === 0) { n /= 2; d /= 2; }
  return `${whole ? `${whole} ` : ''}${n}/${d}"`;
}
