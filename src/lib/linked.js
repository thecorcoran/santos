/** Images that live on a museum's server. The Met gives out picture addresses only through its API. */
import { metApi } from './records';
import { loadImage } from './study';
import { measurePixels } from './measure';

const pending = new Map();
export function resolve(work) {
  if (!work.linked || work.image) return Promise.resolve(work);
  const key = `met-${work.linked.objectId}`;
  if (!pending.has(key)) pending.set(key, (async () => {
    let hit = null;
    try { hit = JSON.parse(sessionStorage.getItem(key)); } catch { /* private browsing */ }
    if (!hit) {
      const r = await fetch(metApi(work.linked.objectId));
      if (!r.ok) throw new Error('museum');
      const o = await r.json();
      if (!o.primaryImage) throw new Error('no image');
      hit = { image: o.primaryImage, thumb: o.primaryImageSmall || o.primaryImage };
      try { sessionStorage.setItem(key, JSON.stringify(hit)); } catch { /* fine */ }
    }
    return Object.assign(work, hit);
  })().catch((e) => { pending.delete(key); throw e; }));
  return pending.get(key);
}

/** Some museums photograph paintings on black. Returns the picture without that margin, in sample pixels. */
export function trimBlack(d, W, H) {
  const dark = (n, at) => { let c = 0; for (let i = 0; i < n; i++) { const o = at(i) * 4; if (Math.max(d[o], d[o + 1], d[o + 2]) <= 16) c++; } return c / n > 0.96; };
  const row = (y) => dark(W, (i) => y * W + i), col = (x) => dark(H, (i) => i * W + x);
  const run = (n, test) => { let k = 0; while (k < n * 0.2 && test(k)) k++; return k ? k + 1 : 0; };
  const t = run(H, row), b = run(H, (k) => row(H - 1 - k)), l = run(W, col), r = run(W, (k) => col(W - 1 - k));
  return [l, t, W - l - r, H - t - b];
}

/**
 * Refines palette and outline box in the browser. The Met and Minneapolis let their pictures be shown but not
 * read, so for them the figures in linked-measurements.json stand.
 */
export async function enrich(work) {
  if (work.measured) return work;
  await resolve(work);
  if (work.linked.source !== 'nga') { work.measured = true; return work; }
  const img = await loadImage(work.image);
  const k = 220 / Math.max(img.naturalWidth, img.naturalHeight), W = Math.round(img.naturalWidth * k), H = Math.round(img.naturalHeight * k);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, W, H);
  work.px = [img.naturalWidth, img.naturalHeight];
  try {
    const [x, y, w, h] = trimBlack(ctx.getImageData(0, 0, W, H).data, W, H);
    const d = ctx.getImageData(x, y, w, h).data, rgb = new Uint8Array(w * h * 3);
    for (let i = 0; i < w * h; i++) { rgb[i * 3] = d[i * 4]; rgb[i * 3 + 1] = d[i * 4 + 1]; rgb[i * 3 + 2] = d[i * 4 + 2]; }
    const m = measurePixels(rgb, w, h), box = m.box || [0, 0, 1, 1];
    work.palette = m.palette.map(([hex, pct, family]) => ({ hex, pct, family }));
    work.box = [(x + box[0] * w) / W, (y + box[1] * h) / H, (box[2] * w) / W, (box[3] * h) / H];
    work.isolated = Boolean(m.box);
  } catch { /* keep the stored figures */ }
  work.measured = true;
  work.ratio = (work.box[3] * work.px[1]) / (work.box[2] * work.px[0]);
  return work;
}
