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

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const file = (n) => path.join(ROOT, 'src/data', n);
const read = (n) => JSON.parse(fs.readFileSync(file(n), 'utf8'));
const write = (n, d) => fs.writeFileSync(file(n), JSON.stringify(d, null, 2) + '\n');
const HOST = { nga: 'https://api.nga.gov', met: 'https://collectionapi.metmuseum.org', mia: 'https://iiif.dx.artsmia.org', ...JSON.parse(process.env.SANTOS_HOSTS || '{}') };
const get = async (url) => { const r = await fetch(url, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r; };

const MUSEUM = {
  nga: { name: 'National Gallery of Art', place: 'Washington, D.C.', page: (q) => `https://www.nga.gov/artworks/${q.objectId}`, image: (q) => `${q.iiif.replace('https://api.nga.gov', HOST.nga)}/full/!1600,1600/0/default.jpg` },
  met: { name: 'The Metropolitan Museum of Art', place: 'New York', page: (q) => `https://www.metmuseum.org/art/collection/search/${q.objectId}`,
    image: async (q) => { const o = await (await get(`${HOST.met}/public/collection/v1/objects/${q.objectId}`)).json(); if (!o.isPublicDomain || !o.primaryImage) throw new Error('no open-access image'); return o.primaryImage; } },
  mia: { name: 'Minneapolis Institute of Art', place: 'Minneapolis', page: (q) => `https://collections.artsmia.org/art/${q.objectId}`, image: (q) => `${HOST.mia}/${q.objectId}.jpg/full/!1600,1600/0/default.jpg` },
};

const queue = read('import-queue.json'), arts = read('artworks.json'), sizes = read('original-sizes.json'), state = read('harvest-state.json');
const only = process.argv.slice(2).find((a) => MUSEUM[a]);
const limit = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a))) || Infinity;
const used = [...arts.map((a) => a.id), ...fs.readdirSync(path.join(ROOT, 'public/images/artworks')).map((f) => f.replace('.jpg', ''))];
let next = Math.max(...used.map((id) => Number(id.slice(4))).filter(Boolean), state.lastId || 0, 574) + 1;
const left = [];
let added = 0;

for (const q of queue) {
  const m = MUSEUM[q.source];
  if (added >= limit || (only && q.source !== only)) { left.push(q); continue; }
  try {
    const res = await get(await m.image(q));
    if (!/image\/jpe?g/.test(res.headers.get('content-type') || '')) throw new Error('not a JPEG');
    const id = `art-${String(next).padStart(3, '0')}`, image = `/images/artworks/${id}.jpg`;
    fs.writeFileSync(path.join(ROOT, 'public', image), Buffer.from(await res.arrayBuffer()));
    const plate = q.source === 'nga';
    const flat = plate ? /retabl|panel|reredos|altar|lunette|painting|hide|deerskin|wall|plate/i.test(q.title) : q.form !== 'bulto';
    arts.push({
      id, saintId: 'devotional-saints', title: q.title, type: flat ? 'retablo' : 'santo', region: q.region || 'New Mexico', thumbnailUrl: image, fullImageUrl: image,
      medium: plate ? `${flat ? 'Painted wooden retablo' : 'Carved polychrome wood bulto'} (Index of American Design)` : q.medium,
      era: plate ? `${q.date} (after historic New Mexico work)` : q.date, artist: plate ? `${q.artist} (Index of American Design)` : q.artist,
      sourceName: `${m.name}${plate ? ` (NGA ${q.objectId})` : ''}`, sourceUrl: m.page(q), license: 'CC0 1.0',
      citation: `${q.artist}, "${q.title}," ${q.date}, ${plate ? 'Index of American Design, ' : ''}${m.name}, ${m.place} (${q.accession}). Open Access.`,
      description: plate ? `${q.title}. Index of American Design watercolor record.` : `${q.title}. ${q.culture}, ${q.date}. ${q.medium}.`,
      ...(q.form && { formHint: q.form }),
    });
    if (q.originalSize) sizes[id] = q.originalSize;
    next++; added++;
    console.log(`+ ${id}  ${m.name}: ${q.title}`);
  } catch (e) { left.push(q); console.log(`  skipped ${q.source} ${q.objectId} ${q.title}: ${e.cause?.code || e.message}`); }
}
write('artworks.json', arts); write('original-sizes.json', sizes); write('import-queue.json', left);
console.log(`\nImported ${added}. Still in the queue: ${left.length}.${added ? ' New pieces need a line in curation.txt.' : ''}`);
if (!added && queue.length) process.exitCode = 1;
