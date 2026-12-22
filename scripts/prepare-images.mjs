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
import { measurePixels } from '../src/lib/measure.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const THUMBS = path.join(ROOT, 'public/images/thumbs');
const OUT = path.join(ROOT, 'src/data/measurements.json');
const arts = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/artworks.json'), 'utf8'));
const old = fs.existsSync(OUT) && !process.argv.includes('--remeasure') ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
fs.mkdirSync(THUMBS, { recursive: true });

async function measure(file) {
  const { data, info } = await sharp(file).rotate().resize(220, 220, { fit: 'inside' }).removeAlpha().toColourspace('srgb').raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const { box, palette } = measurePixels(data, W, H);
  const meta = await sharp(file).rotate().metadata();
  const w = meta.orientation >= 5 ? meta.height : meta.width, h = meta.orientation >= 5 ? meta.width : meta.height;
  return { w, h, box, palette };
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
