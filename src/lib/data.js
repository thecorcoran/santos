/** Joins the harvested records, the hand-reviewed studio layer and the image measurements. */
import saintsData from '../data/saints.json';
import artworksData from '../data/artworks.json';
import queue from '../data/import-queue.json';
import studio from '../data/studio.json';
import measurements from '../data/measurements.json';
import linkedMeasurements from '../data/linked-measurements.json';
import originalSizes from '../data/original-sizes.json';
import vocab from '../data/vocabulary.json';
import { MUSEUMS, toRecord } from './records';

export const FORMS = vocab.forms;
export const COMPS = vocab.compositions;
export const MOTIF_GROUPS = vocab.motifGroups;
export const MOTIFS = Object.fromEntries(Object.values(vocab.motifs).map((m) => [m.id, m]));
export const REGIONS = ['New Mexico', 'Mexico', 'Other Latino'];
export const REGION_LABEL = { 'New Mexico': 'New Mexico', Mexico: 'Mexico', 'Other Latino': 'Andes & South America' };
export const COLORS = {
  red: { label: 'Red', hex: '#b3322c', syn: 'rojo crimson' },
  pink: { label: 'Pink', hex: '#dc9a90', syn: 'rosa salmon' },
  orange: { label: 'Orange', hex: '#d0753a', syn: 'naranja rust' },
  ochre: { label: 'Ochre', hex: '#cfa14c', syn: 'yellow gold amarillo' },
  green: { label: 'Green', hex: '#3f7a5b', syn: 'verde' },
  blue: { label: 'Blue', hex: '#3d6f9c', syn: 'azul' },
  purple: { label: 'Purple', hex: '#6d4a7c', syn: 'morado violet' },
  brown: { label: 'Brown', hex: '#7a5638', syn: 'cafe umber' },
  black: { label: 'Black', hex: '#262220', syn: 'negro' },
  gray: { label: 'Gray', hex: '#85827c', syn: 'grey gris' },
  cream: { label: 'White & cream', hex: '#eee4cc', syn: 'white blanco' },
};

export const norm = (v) =>
  String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

const num = (id) => Number(id.slice(4));
const base = import.meta.env.BASE_URL.replace(/\/$/, '');
const asset = (p) => (!p ? '' : /^https?:/.test(p) ? p : `${base}/${p.replace(/^\/+/, '')}`);
const subjectRow = new Map(saintsData.map((s) => [s.id, s]));

const inRange = (n, a, b) => n >= a && n <= b;

/** The harvester sometimes stored the photographer or uploader as the artist. */
function maker(a, form) {
  const n = num(a.id);
  if (n === 317) return 'Marcos Zapata Inga (Cuzco)';
  if (n === 309) return 'Unidentified Lima painter';
  if (n === 333) return 'Miguel de Santiago (Quito)';
  if (n === 332) return 'Unidentified maker (photo record)';
  if (inRange(n, 307, 318) || inRange(n, 319, 320)) return 'Unidentified Cuzco painter';
  if (inRange(n, 455, 474)) return 'Unidentified Andean painter';
  if ([322, 336, 348, 349, 328].includes(n)) return 'Unidentified Quito School sculptor';
  if (inRange(n, 342, 344)) return 'Unidentified Cuzco painter';
  if ([393, 394, 400, 501].includes(n)) return 'Unidentified painter';
  if ([323, 324, 325, 346, 337, 347].includes(n) || inRange(n, 273, 278)) return 'Unidentified maker';
  if (inRange(n, 396, 401) || form === 'exvoto') return 'Unidentified votive painter';
  if (/^Anonymous ?Unknown|^unknown/i.test(a.artist) || /Unknown author/i.test(a.artist)) return 'Unidentified painter';
  if (/^American 20th Century/.test(a.artist)) return 'Index of American Design staff artist';
  return a.artist;
}

function mediumText(a, form) {
  if (!/devotional painting|gold leaf on canvas|Retablo Ayacuchano|polychrome wood bulto$|Painted wooden retablo/.test(a.medium)) return a.medium;
  return {
    canvas: 'Oil painting', tin: 'Oil on metal', altar: 'Carved, painted or gilded altarpiece', exvoto: 'Modern votive drawing or painting',
    box: 'Painted box with modeled figures', bulto: 'Carved and painted wood', panel: 'Water-based paint on gessoed wood', tinwork: 'Cut and stamped tin',
  }[form];
}

function shortTitle(t) {
  return t
    .replace(/^American 20th Century,\s*/, '')
    .replace(/\s*-\s*From Portfolio.*$/, '')
    .replace(/\s*\(Spanish Colonial Portfolio\)/, '')
    .replace(/["”]+$/, '')
    .trim();
}

/** Open-access pieces shown from the museums' own servers. */
const linked = queue.map((q) => {
  const at = MUSEUMS[q.source].image;
  return { ...toRecord(q, at ? at(q, '1600,1600') : '', at ? at(q, '520,640') : ''), linked: { source: q.source, objectId: q.objectId, px: q.px }, size: q.originalSize };
});

export const WORKS = [...artworksData, ...linked].map((a) => {
  const s = studio[a.id] || {
    subject: a.saintId, comp: 'full', motifs: [], unreviewed: true,
    form: a.formHint || (a.type === 'santo' ? 'bulto' : a.type === 'peruvian-retablo' ? 'box' : a.region === 'New Mexico' ? 'panel' : 'canvas'),
  };
  const m = measurements[a.id] || linkedMeasurements[a.id] || { w: a.linked?.px?.[0] || 4, h: a.linked?.px?.[1] || 5, box: null, palette: [] };
  const subject = subjectRow.get(s.subject) || { id: s.subject, primaryName: a.title, alternateNames: [], attributes: [] };
  const box = m.box || [0, 0, 1, 1];
  const isPlate = /NGA|National Gallery/i.test(`${a.sourceName} ${a.sourceUrl} ${a.citation}`) && a.region === 'New Mexico';
  const flat = ['panel', 'tin', 'canvas', 'tinwork'].includes(s.form);
  return {
    id: a.id, n: num(a.id), subject, form: s.form, comp: s.comp, motifs: s.motifs, note: s.note, probable: s.probable,
    versionOf: s.versionOf || null, unreviewed: s.unreviewed, title: shortTitle(a.title), region: a.region, era: a.era,
    maker: maker(a, s.form), medium: mediumText(a, s.form), isPlate, flat,
    license: a.license, citation: a.citation, sourceName: a.sourceName, sourceUrl: a.sourceUrl,
    image: asset(a.fullImageUrl), thumb: a.linked ? a.thumbnailUrl : asset(`images/thumbs/${a.id}.webp`), linked: a.linked, sizeNote: a.size,
    box, isolated: a.linked ? Boolean(m.cut) : Boolean(m.box), measured: !a.linked, tone: m.tone, px: [m.w, m.h], ratio: (box[3] * m.h) / (box[2] * m.w),
    palette: m.palette.map(([hex, pct, family]) => ({ hex, pct, family })),
  };
});
export const byId = new Map(WORKS.map((w) => [w.id, w]));

const colorsOf = (w, min) => [...new Set(w.palette.map((p) => p.family))].filter(
  (f) => w.palette.reduce((t, p) => t + (p.family === f ? p.pct : 0), 0) >= min
);
/** Reads a height such as 14 1/2"high out of the museum's note, in inches. */
function tall(note) {
  const h = note.match(/^H\. (\d+)(?: (\d+)\/(\d+))? in/) || (/ in\. \(/.test(note) && !/;|a–|Christ:/.test(note) && note.match(/^(?:Overall|Unframed)?:? ?(\d+)(?: (\d+)[\/⁄](\d+))? ×? ?x?/));
  if (h) return +h[1] + (h[2] ? h[2] / h[3] : 0);
  const m = note.match(/(\d+(?: \d+\/\d+)?|\d+\/\d+)\s*(?:"|inches)?\s*(?:high|tall|overall)/i);
  if (!m || /figure|scale|x \d/i.test(note.slice(0, m.index + m[0].length))) return null;
  return m[1].split(' ').reduce((t, p) => { const [a, b] = p.split('/'); return t + (b ? a / b : +a); }, 0);
}
const FORM_ORDER = Object.keys(FORMS);

for (const w of WORKS) {
  w.versions = WORKS.filter((o) => o !== w && (o.versionOf || o.id) === (w.versionOf || w.id));
  w.colors = colorsOf(w, 7);
  const sizeOf = (x) => originalSizes[x.id] || x.sizeNote;
  const sized = [w, ...w.versions].find(sizeOf);
  w.original = sized ? sizeOf(sized).replace(/\s*("|')\s*/g, '$1 ').replace(/ ([;,.)])/g, '$1').trim() : null;
  w.originalHeight = sized ? tall(sizeOf(sized)) : null;
  const words = (...x) => norm(x.flat().join(' ')).split(/[^a-z0-9]+/).filter(Boolean);
  w._index = [
    [6, words(w.subject.primaryName, w.subject.alternateNames || [])],
    [4, words(w.motifs.flatMap((id) => [MOTIFS[id].label, MOTIFS[id].syn]))],
    [3, words(w.title, w.versions.map((v) => v.title))],
    [3, words(colorsOf(w, 5).flatMap((c) => [COLORS[c].label, COLORS[c].syn]))],
    [7, words({ panel: 'retablo tabla', tin: 'retablo lamina', bulto: 'santo figure statue' }[w.form] || '')],
    [2, words(FORMS[w.form].label, FORMS[w.form].hint, COMPS[w.comp], w.medium)],
    [1, words(w.maker, w.region, REGION_LABEL[w.region], w.era, w.id, String(w.n), w.sourceName)],
  ];
}

/** Plates repeated in the archive are shown once, with their other versions attached. */
export const PRIMARY = WORKS.filter((w) => !w.versionOf).sort(
  (a, b) => FORM_ORDER.indexOf(a.form) - FORM_ORDER.indexOf(b.form) || a.n - b.n
);

const STOP = new Set('a an and the of with in on de del la el los las en con for by to'.split(' '));
const TITLES = new Set('st saint san santa santo santos'.split(' '));
export function tokenize(q) {
  const all = norm(q).split(/[^a-z0-9]+/).filter((t) => t && !STOP.has(t));
  const core = all.filter((t) => !TITLES.has(t));
  return (core.length ? core : all).map((t) => (t.length > 4 && /[^s]s$/.test(t) ? t.slice(0, -1) : t));
}
function score(w, tokens) {
  let total = 0;
  for (const t of tokens) {
    let best = 0;
    for (const [weight, words] of w._index)
      for (const word of words) {
        const hit = word === t ? weight + 1 : t.length > 1 && word.startsWith(t) ? weight : 0;
        if (hit > best) best = hit;
      }
    if (!best) return 0;
    total += best;
  }
  return total;
}

/** Words nothing is tagged with ("mantle") are set aside, so "blue mantle" still finds blue. */
const known = new Map();
export function splitTokens(q) {
  const tokens = tokenize(q || '');
  for (const t of tokens) if (!known.has(t)) known.set(t, PRIMARY.some((w) => score(w, [t])));
  return { used: tokens.filter((t) => known.get(t)), ignored: tokens.filter((t) => !known.get(t)) };
}

/** filters: { q, form, subject, motifs[], comp, color, region, record } */
export function search(filters, skip) {
  const { q, form, subject, motifs = [], comp, color, region, record } = filters;
  const { used, ignored } = splitTokens(q);
  if (!used.length && ignored.length) return [];
  const tokens = used;
  const out = [];
  for (const w of PRIMARY) {
    if (skip !== 'form') {
      if (form === 'santos' ? !FORMS[w.form].santo : form && form !== 'all' && w.form !== form) continue;
    }
    if (subject && w.subject.id !== subject) continue;
    if (motifs.length && !motifs.every((m) => w.motifs.includes(m))) continue;
    if (skip !== 'comp' && comp && w.comp !== comp) continue;
    if (skip !== 'color' && color && !w.colors.includes(color)) continue;
    if (skip !== 'region' && region && w.region !== region) continue;
    if (skip !== 'record' && record && (record === 'plate') !== w.isPlate) continue;
    const s = tokens.length ? score(w, tokens) : 1;
    if (s) out.push([s, w]);
  }
  if (tokens.length) out.sort((a, b) => b[0] - a[0]);
  return out.map((x) => x[1]);
}

export const count = (list, fn) => {
  const c = {};
  for (const w of list) for (const k of [fn(w)].flat()) c[k] = (c[k] || 0) + 1;
  return c;
};

const subjectWorks = new Map();
for (const w of PRIMARY) subjectWorks.set(w.subject.id, [...(subjectWorks.get(w.subject.id) || []), w]);
export const SUBJECTS = saintsData
  .filter((s) => subjectWorks.has(s.id))
  .map((s) => ({ ...s, works: subjectWorks.get(s.id) }))
  .sort((a, b) => sortName(a).localeCompare(sortName(b)));
export function sortName(s) { return s.primaryName.replace(/^(St\.|The)\s+/, ''); }
export const subjectById = new Map(SUBJECTS.map((s) => [s.id, s]));

export function suggest(q) {
  const t = norm(q);
  if (t.length < 2) return [];
  const at = (text) => norm(text).split(/[^a-z0-9]+/).some((w) => w.startsWith(t)) || norm(text).startsWith(t);
  const list = [];
  for (const s of SUBJECTS) {
    const alt = [s.primaryName, ...(s.alternateNames || [])].find(at);
    if (alt) list.push({ kind: 'subject', id: s.id, label: s.primaryName, sub: alt !== s.primaryName ? alt : 'Saint or subject', n: s.works.length });
  }
  for (const m of Object.values(MOTIFS)) {
    const n = PRIMARY.filter((w) => w.motifs.includes(m.id)).length;
    if (n && (at(m.label) || m.syn.split(' ').some((x) => x.startsWith(t)))) list.push({ kind: 'motif', id: m.id, label: m.label, sub: 'Detail', n });
  }
  for (const [id, c] of Object.entries(COLORS))
    if (at(c.label) || c.syn.split(' ').some((x) => x.startsWith(t))) list.push({ kind: 'color', id, label: c.label, sub: 'Color', n: PRIMARY.filter((w) => w.colors.includes(id)).length });
  for (const s of SUBJECTS) {
    const attr = (s.attributes || []).find(at);
    if (attr && !list.some((l) => l.kind === 'subject' && l.id === s.id)) list.push({ kind: 'subject', id: s.id, label: s.primaryName, sub: `Traditionally shown with: ${attr}`, n: s.works.length });
  }
  return list.slice(0, 9);
}

/** Subjects whose traditional emblems or patronage include the words, for searches the pictures can't answer. */
export function subjectsFor(q) {
  const ts = tokenize(q || '');
  return ts.length ? SUBJECTS.filter((s) => { const h = norm([...(s.attributes || []), s.patronage].join(' ')).split(/[^a-z]+/); return ts.every((t) => h.some((w) => w.startsWith(t))); }) : [];
}

export function similar(w, n = 6) {
  return PRIMARY.filter((o) => o.id !== (w.versionOf || w.id))
    .map((o) => {
      const shared = o.motifs.filter((m) => w.motifs.includes(m)).length;
      const union = new Set([...o.motifs, ...w.motifs]).size || 1;
      return [shared / union + (o.subject.id === w.subject.id ? 0.55 : 0) + (o.form === w.form ? 0.4 : 0) + (o.comp === w.comp ? 0.12 : 0), o];
    })
    .sort((a, b) => b[0] - a[0]).slice(0, n).map((x) => x[1]);
}

/** Pigments New Mexican santeros are documented as using, by color. A starting point, not an analysis of a piece. */
export const PIGMENTS = {
  red: 'cochineal, or red iron oxide', pink: 'thin cochineal over the gesso', orange: 'iron oxide', ochre: 'yellow iron oxide',
  blue: 'indigo', green: 'indigo with a yellow', brown: 'black walnut, or brown clay', black: 'carbon soot', gray: 'thin carbon black',
  cream: 'bare gesso under aged varnish', purple: 'cochineal with indigo',
};
