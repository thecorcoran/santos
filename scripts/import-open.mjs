#!/usr/bin/env node
/**
 * Imports the hand-picked, open-access santos listed in src/data/import-queue.json from the
 * National Gallery of Art, the Metropolitan Museum and the Minneapolis Institute of Art.
 * Finished entries leave the queue and failures stay in it, so it is safe to re-run.
 *   npm run import:open             all of them
 *   npm run import:open -- 10       the first ten
 *   npm run import:open -- met      one museum
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { MUSEUMS, metApi, toRecord } from '../src/lib/records.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = (n) => path.join(ROOT, 'src/data', n);
const read = (n) => JSON.parse(fs.readFileSync(file(n), 'utf8'));
const write = (n, d) => fs.writeFileSync(file(n), JSON.stringify(d, null, 2) + '\n');
const HOSTS = JSON.parse(process.env.SANTOS_HOSTS || '{}'); // for tests: { "https://api.nga.gov": "http://localhost:8099" }
const swap = (u) => Object.entries(HOSTS).reduce((s, [from, to]) => s.replace(from, to), u);
const get = async (url) => { const r = await fetch(swap(url), { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r; };
async function imageUrl(q) {
  if (q.source !== 'met') return MUSEUMS[q.source].image(q, '1600,1600');
  const o = await (await get(metApi(q.objectId))).json();
  if (!o.isPublicDomain || !o.primaryImage) throw new Error('no open-access image');
  return o.primaryImage;
}

const queue = read('import-queue.json'), arts = read('artworks.json'), sizes = read('original-sizes.json');
const only = process.argv.slice(2).find((a) => MUSEUMS[a]);
const limit = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a))) || Infinity;
const left = [];
let added = 0;

for (const q of queue) {
  if (added >= limit || (only && q.source !== only)) { left.push(q); continue; }
  try {
    const res = await get(await imageUrl(q));
    if (!/image\/jpe?g/.test(res.headers.get('content-type') || '')) throw new Error('not a JPEG');
    const { id } = q, image = `/images/artworks/${id}.jpg`;
    await sharp(Buffer.from(await res.arrayBuffer())).rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(ROOT, 'public', image));
    await new Promise((r) => setTimeout(r, 400));
    arts.push(toRecord(q, image));
    if (q.originalSize) sizes[id] = q.originalSize;
    added++;
    console.log(`+ ${id}  ${q.title}`);
  } catch (e) { left.push(q); console.log(`  skipped ${q.source} ${q.objectId} ${q.title}: ${e.cause?.code || e.message}`); }
}
write('artworks.json', arts); write('original-sizes.json', sizes); write('import-queue.json', left);
console.log(`\nImported ${added}. Still in the queue: ${left.length}.`);
if (!added && queue.length) process.exitCode = 1;
