#!/usr/bin/env node
/**
 * 1. Makes small WebP thumbnails (public/images/thumbs, git-ignored, rebuilt on deploy).
 * 2. Measures each new image: outline box of the piece, proportions, and a palette
 *    with the backdrop (paper, museum gray) left out. Saved to src/data/measurements.json.
 * Use --remeasure to redo every measurement.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const THUMBS = path.join(ROOT, 'public/images/thumbs');
const OUT = path.join(ROOT, 'src/data/measurements.json');
const arts = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/artworks.json'), 'utf8'));
const old = fs.existsSync(OUT) && !process.argv.includes('--remeasure') ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
fs.mkdirSync(THUMBS, { recursive: true });

const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
function toLab(r, g, b) {
  const R = lin(r), G = lin(g), B = lin(b);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
const median = (a) => a.slice().sort((x, y) => x - y)[a.length >> 1];

export function family([L, a, b]) {
  const c = Math.hypot(a, b);
  const h = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  if (L < 22 && c < 14) return 'black';
  if ((L > 78 && c < 26) || (L > 70 && c < 24 && h > 45 && h < 120)) return 'cream';
  if (c < 9) return L < 30 ? 'black' : 'gray';
  if (h < 48 || h >= 345) return c < 22 && L > 62 ? 'pink' : c < 20 ? 'brown' : L > 62 ? 'pink' : 'red';
  if (h < 68) return c > 38 && L > 45 ? 'orange' : 'brown';
  if (h < 105) return L > 48 && c > 24 ? 'ochre' : 'brown';
  if (h < 195) return 'green';
  if (h < 295) return 'blue';
  return 'purple';
}

async function measure(file) {
  const { data, info } = await sharp(file).rotate().resize(220, 220, { fit: 'inside' }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const lab = Array.from({ length: W * H }, (_, i) => toLab(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]));
  const ring = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (x < 3 || y < 3 || x >= W - 3 || y >= H - 3) ring.push(y * W + x);
  const med = [0, 1, 2].map((k) => median(ring.map((i) => lab[i][k])));
  const plain = ring.filter((i) => dist(lab[i], med) < 11).length / ring.length > 0.62 && med[0] > 30;
  const bg = new Uint8Array(W * H);
  if (plain) {
    const stack = ring.filter((i) => dist(lab[i], med) < 15);
    stack.forEach((i) => (bg[i] = 1));
    while (stack.length) {
      const i = stack.pop(), x = i % W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W])
        if (j >= 0 && j < W * H && !bg[j] && dist(lab[j], med) < 15) { bg[j] = 1; stack.push(j); }
    }
  }
  // Studio photos fade from light to dark gray: follow the smooth, colorless backdrop inward.
  const chroma = (i) => Math.hypot(lab[i][1], lab[i][2]);
  const studio = Math.hypot(med[1], med[2]) < 5 && med[0] > 12 && med[0] < 85 && ring.filter((i) => chroma(i) < 6).length / ring.length > 0.9;
  if (studio) {
    const stack = ring.filter((i) => chroma(i) < 6);
    stack.forEach((i) => (bg[i] = 1));
    while (stack.length) {
      const i = stack.pop(), x = i % W;
      for (const j of [x > 0 ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W])
        if (j >= 0 && j < W * H && !bg[j] && chroma(j) < 6 && dist(lab[j], lab[i]) < 3.2) { bg[j] = 1; stack.push(j); }
    }
  }
  // Box around the dense part of the piece, so signatures and page numbers are ignored.
  const span = (n, m, at) => {
    const counts = Array.from({ length: n }, (_, i) => { let c = 0; for (let j = 0; j < m; j++) c += bg[at(i, j)] ? 0 : 1; return c / m; });
    let best = [0, n - 1], score = -1, s = -1, sum = 0, gap = 0;
    for (let i = 0; i <= n; i++) {
      if (i < n && counts[i] > 0.02) { if (s < 0) { s = i; sum = 0; } sum += counts[i]; gap = 0; }
      else if (s >= 0 && (++gap > n * 0.075 || i === n)) { if (sum > score) { score = sum; best = [s, Math.min(n - 1, i - gap)]; } s = -1; gap = 0; }
    }
    return best;
  };
  let box = [0, 0, 1, 1], isolated = false;
  if (plain || studio) {
    const [y0, y1] = span(H, W, (i, j) => i * W + j), [x0, x1] = span(W, H, (i, j) => j * W + i);
    if (x1 - x0 > W * 0.12 && y1 - y0 > H * 0.12) {
      box = [x0 / W, y0 / H, (x1 - x0 + 1) / W, (y1 - y0 + 1) / H].map((v) => +v.toFixed(3));
      isolated = true;
    }
  }
  const pts = [];
  for (let y = Math.floor(box[1] * H); y < (box[1] + box[3]) * H - 0.5; y++)
    for (let x = Math.floor(box[0] * W); x < (box[0] + box[2]) * W - 0.5; x++) { const i = y * W + x; if (!bg[i]) pts.push(i); }
  // k-means in Lab, seeded far apart so small bright accents survive.
  const cs = [lab[pts[pts.length >> 1]]];
  while (cs.length < 9) {
    let bi = pts[0], bd = -1;
    for (let k = 0; k < pts.length; k += 7) { const d = Math.min(...cs.map((c) => dist(c, lab[pts[k]]))); if (d > bd) { bd = d; bi = pts[k]; } }
    cs.push(lab[bi]);
  }
  let groups;
  for (let it = 0; it < 14; it++) {
    groups = cs.map(() => ({ n: 0, s: [0, 0, 0], rgb: [0, 0, 0] }));
    for (const i of pts) {
      let b = 0, bd = 1e9;
      for (let k = 0; k < cs.length; k++) { const d = dist(cs[k], lab[i]); if (d < bd) { bd = d; b = k; } }
      const g = groups[b]; g.n++;
      for (let k = 0; k < 3; k++) { g.s[k] += lab[i][k]; g.rgb[k] += data[i * 3 + k]; }
    }
    groups.forEach((g, k) => { if (g.n) cs[k] = g.s.map((v) => v / g.n); });
  }
  let pal = groups.filter((g) => g.n).map((g) => ({ n: g.n, lab: g.s.map((v) => v / g.n), rgb: g.rgb.map((v) => v / g.n) })).sort((a, b) => b.n - a.n);
  const merged = [];
  for (const p of pal) {
    const m = merged.find((q) => dist(q.lab, p.lab) < 11);
    if (m) { for (let k = 0; k < 3; k++) { m.lab[k] = (m.lab[k] * m.n + p.lab[k] * p.n) / (m.n + p.n); m.rgb[k] = (m.rgb[k] * m.n + p.rgb[k] * p.n) / (m.n + p.n); } m.n += p.n; }
    else merged.push(p);
  }
  const palette = merged.filter((p) => p.n / pts.length > 0.015).sort((a, b) => b.n - a.n).slice(0, 8).map((p) => [
    '#' + p.rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''), Math.round((p.n / pts.length) * 100), family(p.lab),
  ]);
  const meta = await sharp(file).rotate().metadata();
  const w = meta.orientation >= 5 ? meta.height : meta.width, h = meta.orientation >= 5 ? meta.width : meta.height;
  return { w, h, box: isolated ? box : null, palette };
}

const out = {};
let made = 0, measured = 0;
const queue = arts.slice();
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let a; (a = queue.shift()); ) {
    const src = path.join(ROOT, 'public', a.fullImageUrl.replace(/^\/+/, ''));
    const thumb = path.join(THUMBS, `${a.id}.webp`);
    if (!fs.existsSync(thumb) || fs.statSync(thumb).mtimeMs < fs.statSync(src).mtimeMs) {
      await sharp(src).rotate().resize(520, 640, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 76 }).toFile(thumb);
      made++;
    }
    out[a.id] = old[a.id] || (measured++, await measure(src));
  }
}));
fs.writeFileSync(OUT, '{\n' + arts.map((a) => `${JSON.stringify(a.id)}: ${JSON.stringify(out[a.id])}`).join(',\n') + '\n}\n');
console.log(`Images: ${made} thumbnails made, ${measured} measured, ${arts.length} total.`);
