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

/** Works out palette and outline box in the browser, since linked pieces were not measured at build time. */
export async function enrich(work) {
  if (!work.linked || work.palette.length) return work;
  await resolve(work);
  const img = await loadImage(work.image);
  const k = 220 / Math.max(img.naturalWidth, img.naturalHeight), W = Math.round(img.naturalWidth * k), H = Math.round(img.naturalHeight * k);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, W, H);
  work.px = [img.naturalWidth, img.naturalHeight];
  try {
    const d = ctx.getImageData(0, 0, W, H).data, rgb = new Uint8Array(W * H * 3);
    for (let i = 0; i < W * H; i++) { rgb[i * 3] = d[i * 4]; rgb[i * 3 + 1] = d[i * 4 + 1]; rgb[i * 3 + 2] = d[i * 4 + 2]; }
    const m = measurePixels(rgb, W, H);
    work.palette = m.palette.map(([hex, pct, family]) => ({ hex, pct, family }));
    if (m.box) { work.box = m.box; work.isolated = true; }
  } catch { work.viewOnly = true; /* the museum allows display but not pixel reading */ }
  work.ratio = (work.box[3] * work.px[1]) / (work.box[2] * work.px[0]);
  return work;
}
