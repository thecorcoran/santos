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
/** SVG filters that give the outline and tone views without reading pixels, for museums that forbid it. */
export function paint(work, { mode, steps = 4, detail = 5, shown = 380 }) {
  if (mode === 'color') return '';
  const id = mode === 'lines' ? `lines-${detail}-${Math.round(shown / 95)}` : `tone-${steps}-${(work.tone || [0, 255]).join('-')}`;
  if (!document.getElementById(id)) {
    let body;
    const z = Math.min(5, Math.max(1, shown / 380)); // line width follows the size on screen or paper
    if (mode === 'lines') {
      const cut = 23 - detail * 2, slope = (-0.92 * 255) / 7, at = 1 + (0.92 * (127.5 + cut)) / 7;
      const only = (row, name) => `<feColorMatrix in="edge" type="matrix" values="${`${row} 0 0 `.repeat(3)}0 0 0 0 1" result="${name}"/>`;
      body = `<feGaussianBlur in="SourceGraphic" stdDeviation="${0.7 * z}" result="a"/><feGaussianBlur in="a" stdDeviation="${2.6 * z}" result="b"/>
        <feComponentTransfer in="a" result="n">${['R', 'G', 'B'].map((c) => `<feFunc${c} type="linear" slope="-1" intercept="1"/>`).join('')}</feComponentTransfer>
        <feComposite in="n" in2="b" operator="arithmetic" k1="0" k2="1" k3="1" k4="-0.5" result="d"/>
        <feComponentTransfer in="d" result="edge">${['R', 'G', 'B'].map((c) => `<feFunc${c} type="linear" slope="${slope}" intercept="${at}"/>`).join('')}</feComponentTransfer>
        ${only('1 0 0', 'r')}${only('0 1 0', 'g')}${only('0 0 1', 'bl')}<feBlend in="r" in2="g" mode="darken" result="rg"/><feBlend in="rg" in2="bl" mode="darken" result="ink"/><feComposite in="ink" in2="SourceGraphic" operator="in"/>`;
    } else {
      const [lo, hi] = work.tone || [0, 255], k = 255 / Math.max(1, hi - lo);
      const table = Array.from({ length: steps }, (_, i) => ((28 + (i / (steps - 1)) * 220) / 255).toFixed(3)).join(' ');
      const each = (f) => ['R', 'G', 'B'].map((c) => `<feFunc${c} ${f}/>`).join('');
      body = `<feGaussianBlur stdDeviation="0.8"/><feColorMatrix type="matrix" values="${'.3 .59 .11 0 0 '.repeat(3)}0 0 0 1 0"/>
        <feComponentTransfer>${each(`type="linear" slope="${k}" intercept="${(-lo * k) / 255}"`)}</feComponentTransfer><feComponentTransfer>${each(`type="discrete" tableValues="${table}"`)}</feComponentTransfer>`;
    }
    document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">${body}</filter></svg>`);
  }
  return `url(#${id})`;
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
  const w = c.width, h = c.height;
  let id;
  try { id = ctx.getImageData(0, 0, w, h); } catch { c.style.filter = paint(work, { mode, steps, detail, shown: max > 1000 ? 620 : 380 }); return c; }
  const d = id.data;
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
