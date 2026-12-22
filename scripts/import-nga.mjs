#!/usr/bin/env node
/**
 * Imports the hand-picked, open-access santos listed in src/data/nga-queue.json
 * straight from the National Gallery of Art. Finished entries leave the queue, so it is safe to re-run.
 *   npm run import:nga            all of them
 *   npm run import:nga -- 10      the first ten
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = (n) => path.join(ROOT, 'src/data', n);
const read = (n) => JSON.parse(fs.readFileSync(file(n), 'utf8'));
const write = (n, d) => fs.writeFileSync(file(n), JSON.stringify(d, null, 2) + '\n');

const queue = read('nga-queue.json'), arts = read('artworks.json'), sizes = read('original-sizes.json');
const state = read('harvest-state.json');
const limit = Number(process.argv[2]) || queue.length;
const used = [...arts.map((a) => a.id), ...fs.readdirSync(path.join(ROOT, 'public/images/artworks')).map((f) => f.replace('.jpg', ''))];
let next = Math.max(...used.map((id) => Number(id.slice(4))), state.lastId || 0, 574) + 1;
const left = [];
let added = 0;

for (const q of queue) {
  if (added >= limit) { left.push(q); continue; }
  try {
    const res = await fetch(`${q.iiif}/full/!1600,1600/0/default.jpg`, { signal: AbortSignal.timeout(60000) });
    if (!res.ok || !/image\/jpe?g/.test(res.headers.get('content-type') || '')) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    const id = `art-${String(next).padStart(3, '0')}`, image = `/images/artworks/${id}.jpg`;
    fs.writeFileSync(path.join(ROOT, 'public', image), buf);
    const flat = /retabl|panel|reredos|altar|lunette|painting|hide|deerskin|wall|plate/i.test(q.title);
    const source = `National Gallery of Art (NGA ${q.ngaId})`;
    arts.push({
      id, saintId: 'devotional-saints', title: q.title, type: flat ? 'retablo' : 'santo', region: 'New Mexico',
      thumbnailUrl: image, fullImageUrl: image,
      medium: flat ? 'Painted wooden retablo (Index of American Design)' : 'Carved polychrome wood bulto (Index of American Design)',
      era: `${q.date} (after historic New Mexico work)`, artist: `${q.artist} (Index of American Design)`,
      sourceName: source, sourceUrl: `https://www.nga.gov/artworks/${q.ngaId}`, license: 'CC0 1.0',
      citation: `${q.artist}, "${q.title}," ${q.date}, Index of American Design, National Gallery of Art, Washington, D.C. (Accession ${q.accession} / NGA ${q.ngaId}). Open Access.`,
      description: `${q.title}. Index of American Design watercolor record.`,
    });
    if (q.originalSize) sizes[id] = q.originalSize;
    next++; added++;
    console.log(`+ ${id}  ${q.title}`);
  } catch (e) { left.push(q); console.log(`  skipped ${q.ngaId} ${q.title}: ${e.cause?.code || e.message}`); }
}
write('artworks.json', arts); write('original-sizes.json', sizes); write('nga-queue.json', left);
console.log(`\nImported ${added}. Still in the queue: ${left.length}.${added ? ' New pieces need a line in curation.txt.' : ''}`);
if (!added && queue.length) process.exitCode = 1;
