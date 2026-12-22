#!/usr/bin/env node
/**
 * Turns the hand-edited src/data/curation.txt into src/data/studio.json, checking every code.
 * Works without curation too: a newly harvested piece simply shows up as "not yet reviewed".
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const D = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'));
const arts = new Map([...read('artworks.json'), ...read('import-queue.json')].map((a) => [a.id, a]));
const subjects = new Set(read('saints.json').map((s) => s.id));
const { forms, compositions, motifs } = read('vocabulary.json');
const out = {}, errors = [];

fs.readFileSync(path.join(D, 'curation.txt'), 'utf8').split('\n').forEach((line, n) => {
  if (!line.trim() || line.startsWith('#')) return;
  const [ids, rawSubject, form, comp, codes, note = ''] = line.split('|').map((s) => s.trim());
  const bad = (m) => errors.push(`curation.txt line ${n + 1}: ${m}`);
  const list = ids.split(/[=,]/).map((i) => `art-${i.trim().padStart(3, '0')}`);
  const subject = rawSubject.replace(/^\?/, '');
  if (!forms[form]) bad(`unknown form "${form}"`);
  if (!compositions[comp]) bad(`unknown composition "${comp}"`);
  if (subject !== '-' && !subjects.has(subject)) bad(`unknown subject "${subject}"`);
  const motifIds = (codes || '').split(/\s+/).filter(Boolean).map((c) => motifs[c]?.id || bad(`unknown motif code "${c}"`));
  for (const id of list) {
    if (!arts.has(id)) { bad(`${id} is not in artworks.json`); continue; }
    if (out[id]) bad(`${id} is listed twice`);
    out[id] = {
      subject: subject === '-' ? arts.get(id).saintId : subject, form, comp, motifs: motifIds,
      ...(rawSubject.startsWith('?') && { probable: true }), ...(note && { note }),
      ...(id !== list[0] && { versionOf: list[0] }),
    };
  }
});
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
fs.writeFileSync(path.join(D, 'studio.json'), '{\n' + Object.entries(out).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
const todo = [...arts.keys()].filter((id) => !out[id]);
console.log(`Curated ${Object.keys(out).length} of ${arts.size} works.${todo.length ? ` Not yet reviewed: ${todo.join(', ')}` : ''}`);
