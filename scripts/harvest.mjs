#!/usr/bin/env node
/**
 * Unified Resumable Open-Access Harvester, Status Tracker & Permanent Prune Tool
 * for the Santos & Retablos Pictorial Directory.
 *
 * Usage:
 *   node scripts/harvest.mjs --status              # Show per-source completion status table
 *   node scripts/harvest.mjs --limit 100           # Resume harvesting up to 100 new verified artworks
 *   node scripts/harvest.mjs --source miguel-cabrera --limit 30  # Harvest a single source
 *   node scripts/harvest.mjs --prune art-123 ...   # Permanently prune artworks & blocklist their URLs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const OUT_DIR = path.join(ROOT, 'public', 'images', 'artworks');
const ARTWORKS_PATH = path.join(ROOT, 'src', 'data', 'artworks.json');
const SAINTS_PATH = path.join(ROOT, 'src', 'data', 'saints.json');
const STATE_PATH = path.join(ROOT, 'src', 'data', 'harvest-state.json');

const UA = 'SantosDirectoryBot/1.0 (https://github.com/thecorcoran/santos)';

// Strict non-devotional & non-artwork exclusion filter
const EXCLUDE_TITLE_RE =
  /\.(pdf|djvu|svg|ogg|webm|mp4|tif|tiff)$|National Gallery of Australia|street scene|Santo, Texas|Palo Santo|aeropuerto|facade|shop exterior|Huaca El Retablo|Enfrentamientos|alcaldesa|Buckskin|Chest|Chair|Table|Bench|Door|Bed|Blanket|Colcha|Embroidery|Candlestick|Sconce|Lantern|Chandelier|Key|Lock|Iron|Spur|Bridle|Saddle|Weaving|Textile|Pottery|Jar|Bowl|Basket|Frame Only|Border Design|Miscellaneous Design|Ornament|Scroll|Motif|Floral Design|Altar Cloth|Vestment|Cope|Chasuble|Kenia OS|Cathedral|Catedral|Church|Basilica|Interior|Exterior|Plano |Dama principal|Casta|De español|De mestizo|De indio|De mulato|De negro|De lobo|De coyote|Portrait of|Retrato de|Doña |Dona |Sor Juana|Viceroy|Virrey|Bishop|Obispo|Archbishop|Arzobispo|Map of|Mapa |Signature|Firma |Plaque|Placa |Tomb|Tumba|Street|Calle|Plaza|Museum exterior|Museo exterior|Sabine Hills|Rocca Santo|Civitella|Campo Santo|Todos os Santos|Castle Sant|Firearm|Soldados|Sargento|Mosquetero|Arquebus|Visé|Auch|Rimac|cerro San|viejo San Carlos|Juan Correa de Vivar/i;

const SOURCES = [
  {
    id: 'nga-bultos',
    name: 'NGA New Mexico Bultos',
    query: 'intitle:Bulto intitle:NGA',
    defaultType: 'santo',
    defaultRegion: 'New Mexico',
    sourceLabel: 'National Gallery of Art (Index of American Design)',
    allowedLicenses: /public domain|cc0/i,
  },
  {
    id: 'nga-retablos',
    name: 'NGA New Mexico Retablos',
    query: 'intitle:Retablo intitle:NGA',
    defaultType: 'retablo',
    defaultRegion: 'New Mexico',
    sourceLabel: 'National Gallery of Art (Index of American Design)',
    allowedLicenses: /public domain|cc0/i,
  },
  {
    id: 'nga-santos',
    name: 'NGA New Mexico Santos',
    query: 'intitle:Santo intitle:NGA',
    defaultType: 'santo',
    defaultRegion: 'New Mexico',
    sourceLabel: 'National Gallery of Art (Index of American Design)',
    allowedLicenses: /public domain|cc0/i,
  },
  {
    id: 'nga-spanish-colonial',
    name: 'NGA Spanish Colonial Designs of NM',
    query: '"Spanish Colonial Designs of New Mexico" NGA',
    defaultType: 'retablo',
    defaultRegion: 'New Mexico',
    sourceLabel: 'National Gallery of Art (Spanish Colonial Designs of New Mexico)',
    allowedLicenses: /public domain|cc0/i,
    requireTitleMatch:
      /Saint|St\.|San |Santa |Santo|Bulto|Retablo|Christ|Cristo|Virgin|Madonna|Guadalupe|Sacred Heart|Annunciation|Crucif|Altar|Angel|Archangel|Holy|Joseph|Michael|Anthony|Francis|Rita|Barbara|Roch|Acacius|Cross|Trinity|Mater/i,
  },
  {
    id: 'peruvian-retablos',
    name: 'Peruvian Retablos Ayacuchanos',
    query: 'retablo ayacuchano',
    defaultType: 'peruvian-retablo',
    defaultRegion: 'Other Latino',
    sourceLabel: 'Wikimedia Commons (Peruvian Folk Art Archive)',
    allowedLicenses: /public domain|cc0|cc by/i,
    requireTitleMatch: /retablo|ayacucho|nacimiento|belen|navide/i,
  },
  {
    id: 'mexican-oil-on-tin',
    name: 'Mexican Oil-on-Tin Retablos',
    query: '"oil on tin" retablo OR Mexico OR saint OR Virgin',
    defaultType: 'retablo',
    defaultRegion: 'Mexico',
    sourceLabel: 'Mexican Folk Retablo Archive (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0|cc by/i,
  },
  {
    id: 'mexican-exvotos',
    name: 'Mexican Ex-Voto Paintings',
    query: 'exvoto Mexico OR "ex-voto" Mexico',
    defaultType: 'retablo',
    defaultRegion: 'Mexico',
    sourceLabel: 'Mexican Ex-Voto Archive (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0|cc by/i,
    requireTitleMatch: /exvoto|ex-voto|retablo|milagro|virgen|se[ñn]or|san |santa /i,
  },
  {
    id: 'miguel-cabrera',
    name: 'Miguel Cabrera (New Spain)',
    query: 'intitle:"Miguel Cabrera"',
    defaultType: 'retablo',
    defaultRegion: 'Mexico',
    sourceLabel: 'New Spain Colonial Archive — Miguel Cabrera (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0/i,
    requireTitleMatch:
      /Virgen|Virgin|Guadalupe|San |Santa |Saint|Cristo|Christ|Trinidad|Trinity|Inmaculada|Dolorosa|Luz|Refugio|Carmen|Rosario|Anunciaci|Sagrada|Coraz[oó]n|Apocalipsis|Ni[ñn]o/i,
  },
  {
    id: 'jose-de-paez',
    name: 'José de Páez (New Spain)',
    query: 'intitle:"Páez" OR intitle:"Paez" Virgen OR San OR Santa OR Guadalupe OR Cristo OR Virgin OR Saint',
    defaultType: 'retablo',
    defaultRegion: 'Mexico',
    sourceLabel: 'New Spain Colonial Archive — José de Páez (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0/i,
    requireTitleMatch: /P[aá]ez/i,
  },
  {
    id: 'juan-correa',
    name: 'Juan Correa (New Spain)',
    query: 'intitle:"Juan Correa"',
    defaultType: 'retablo',
    defaultRegion: 'Mexico',
    sourceLabel: 'New Spain Colonial Archive — Juan Correa (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0/i,
    requireTitleMatch:
      /Virgen|Virgin|Guadalupe|San |Santa |Saint|Cristo|Christ|Trinidad|Inmaculada|Dolorosa|Apocalipsis|Asunci|Anunciaci|Natividad|Adoraci|Arc[aá]ngel|Ni[ñn]o|Pascua/i,
  },
  {
    id: 'cristobal-villalpando',
    name: 'Cristóbal de Villalpando (New Spain)',
    query: 'intitle:"Villalpando"',
    defaultType: 'retablo',
    defaultRegion: 'Mexico',
    sourceLabel: 'New Spain Colonial Archive — Cristóbal de Villalpando (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0/i,
    requireTitleMatch:
      /Virgen|Virgin|Guadalupe|San |Santa |Saint|Cristo|Christ|Trinidad|Inmaculada|Dolorosa|Anunciaci|Transfiguraci|Apocalipsis|Arc[aá]ngel|Miguel|Jos[eé]|Francisco/i,
  },
  {
    id: 'mali-lima',
    name: 'Museo de Arte de Lima (MALI)',
    query: '"Museo de Arte de Lima" Virgen OR San OR Santa OR Cristo OR Arcángel',
    defaultType: 'retablo',
    defaultRegion: 'Other Latino',
    sourceLabel: 'Museo de Arte de Lima — MALI (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0|cc by/i,
    requireTitleMatch:
      /Virgen|San |Santa |Cristo|Arc[aá]ngel|Jes[uú]s|Inmaculada|Dolorosa|Guadalupe|Trinidad|Anunciaci|Adoraci|Natividad|Sagrada Familia|Bulto|Retablo/i,
  },
  {
    id: 'andean-schools',
    name: 'Holguín, Cuzco & Quito Schools',
    query: '"Melchor Pérez de Holguín" OR "Escuela cusqueña" OR "Escuela quiteña"',
    defaultType: 'retablo',
    defaultRegion: 'Other Latino',
    sourceLabel: 'Andean Colonial School (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0|cc by/i,
    requireTitleMatch:
      /Virgen|Virgin|San |Santa |Saint|Cristo|Christ|Arc[aá]ngel|Angel|Jes[uú]s|Inmaculada|Dolorosa|Trinidad|Sagrada|Natividad|Piedad|Bulto|Escultura/i,
  },
  {
    id: 'brooklyn-andean',
    name: 'Brooklyn Museum (Andean Colonial)',
    query: '"Brooklyn Museum" Peru OR Cuzco Virgin OR Saint OR Archangel OR Christ OR Mary OR Joseph',
    defaultType: 'retablo',
    defaultRegion: 'Other Latino',
    sourceLabel: 'Brooklyn Museum (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0/i,
    requireTitleMatch:
      /Virgin|Saint|St\.|San |Santa |Archangel|Angel|Christ|Jesus|Mary|Joseph|Nativity|Annunciation|Crucifix|Madonna|Trinity|Adoration|Flight|Coronation|Assumption|Immaculate|Rosary|Sorrow|Dolorosa|Guadalupe/i,
  },
  {
    id: 'calamarca-archangels',
    name: 'Master of Calamarca (Bolivia)',
    query: 'Master of Calamarca',
    defaultType: 'retablo',
    defaultRegion: 'Other Latino',
    sourceLabel: 'Master of Calamarca, Bolivia (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0|cc by/i,
  },
];

function stripHtml(str = '') {
  return String(str).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

function loadState() {
  if (fs.existsSync(STATE_PATH)) {
    return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
  }
  return { updatedAt: null, prunedUrls: [], sources: {} };
}

function saveState(state) {
  state.updatedAt = new Date().toISOString();
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + '\n', 'utf8');
}

function classifySaintId(rawTitle, descText, defaultType, defaultRegion) {
  // Strip artist names that contain saint names (e.g. "Cristóbal de Villalpando")
  const cleanedTitle = rawTitle
    .replace(/Crist[oó]bal de Villalpando/gi, '')
    .replace(/Basilio de Santa Cruz Pumacallao/gi, '')
    .replace(/Basilio Santa Cruz/gi, '');
  const t = `${cleanedTitle} ${descText}`.toLowerCase();

  if (/santa rosa de lima|saint rose of lima/.test(t)) return 'santa-rosa-de-lima';
  if (/santa rita|saint rita|st\.?\s*rita/.test(t)) return 'st-rita';
  if (/guadalupe|guadaloupe/.test(t)) return 'our-lady-of-guadalupe';
  if (/atocha|ni[ñn]o de atocha|christ child|divino ni[ñn]o/.test(t)) return 'santo-nino-de-atocha';
  if (/san jos[eé]|saint joseph|st\.?\s*joseph|holy family|sagrada familia|nativity|nacimiento|navide|natividad/.test(t)) return 'san-jose';
  if (/san francisco|saint francis|st\.?\s*francis|friar/.test(t)) return 'st-francis-of-assisi';
  if (/san miguel|saint michael|st\.?\s*michael|archangel michael|arc[aá]ngel miguel/.test(t)) return 'san-miguel-arcangel';
  if (/san rafael|saint raphael|archangel raphael|arc[aá]ngel rafael|arcabucero|calamarca/.test(t)) return 'san-rafael';
  if (/san antonio|saint anthony|st\.?\s*anthony/.test(t)) return 'san-antonio';
  if (/san isidro|san ysidro|saint isidore/.test(t)) return 'san-isidro-labrador';
  if (/santiago|saint james|st\.?\s*james/.test(t)) return 'santiago';
  if (/santa b[aá]rbara|saint barbara|st\.?\s*barbara/.test(t)) return 'santa-barbara';
  if (/dolores|sorrows|dolorosa|soledad|pieta|piedad|pity|encuentro/.test(t)) return 'our-lady-of-sorrows';
  if (/carmen|carmel|purgatory|animas|[áa]nimas/.test(t)) return 'our-lady-of-mount-carmel';
  if (/refugio|refuge/.test(t)) return 'our-lady-of-refuge';
  if (/luz|mother of light/.test(t)) return 'our-lady-of-light';
  if (/inmaculada|immaculate|purisima|pur[íi]sima/.test(t)) return 'immaculate-conception';
  if (/rosario|rosary/.test(t)) return 'our-lady-of-the-rosary';
  if (/lorenzo|laurence|lawrence/.test(t)) return 'san-lorenzo';
  if (/ignacio|ignatius/.test(t)) return 'san-ignacio';
  if (/roque|roch|rocce/.test(t)) return 'san-roque';
  if (/acacio|acacius/.test(t)) return 'san-acacio';
  if (/jorge|george/.test(t)) return 'san-jorge';
  if (/teresa|theresa/.test(t)) return 'santa-teresa';
  if (/jer[oó]nimo|geronimo|jerome/.test(t)) return 'san-jeronimo';
  if (/juan bautista|john the baptist/.test(t)) return 'san-juan-bautista';
  if (/crist[oó]bal|christopher/.test(t)) return 'san-cristobal';
  if (/andr[eé]s|andrew/.test(t)) return 'san-andres';
  if (/juli[aá]n|julian/.test(t)) return 'san-julian';
  if (/nepomuceno|nepomucene|nepomuk/.test(t)) return 'san-juan-nepomuceno';
  if (/vicente ferrer|vincent ferrer/.test(t)) return 'san-vicente-ferrer';
  if (/pascual|paschal/.test(t)) return 'san-pascual-bailon';
  if (/gertrudis|gertrude/.test(t)) return 'santa-gertrudis';
  if (/eduviges|hedwig/.test(t)) return 'santa-eduviges';
  if (/camilo|camillus/.test(t)) return 'san-camilo';
  if (/domingo|dominic/.test(t)) return 'santo-domingo';
  if (/longino|longinus/.test(t)) return 'san-longino';
  if (/procopio|procopius/.test(t)) return 'san-procopio';
  if (/ver[oó]nica|veronica|rostro/.test(t)) return 'santa-veronica';
  if (/sacred heart|coraz[oó]n|cristo|christo|christ|jes[uú]s|crucif|se[ñn]or|senor|resurrecci|pasi[oó]n|cross|cruz|trinity|trinidad|transfiguraci/.test(t)) return 'sacred-heart';
  if (/virgin|virgen|madonna|our lady|nuestra se[ñn]ora|mar[ií]a|annunciation|anunciaci|asunci|assumption|coronation|apocalipsis/.test(t)) return 'marian-devotion';
  if (defaultType === 'peruvian-retablo') return 'ayacucho-folk';
  if (/ex-?voto/.test(t)) return 'mexican-exvoto';
  if (defaultRegion === 'Mexico') return 'mexican-exvoto';
  return 'devotional-saints';
}

function classifyType(title, defaultType) {
  const t = title.toLowerCase();
  if (defaultType === 'peruvian-retablo') return 'peruvian-retablo';
  if (/bulto|statue|escultura|polychromed wooden figure|crucifix/.test(t)) return 'santo';
  if (/retablo|ex-?voto|oil on tin|oil on copper|altar panel|lunette/.test(t)) return 'retablo';
  return defaultType;
}

function cleanTitle(fileTitle) {
  return fileTitle
    .replace(/^File:/, '')
    .replace(/\.(jpe?g|png|tiff?)$/i, '')
    .replace(/_/g, ' ')
    .replace(/\s+\(\d{6,}\)$/, '')
    .trim();
}

async function fetchTotalHits(query) {
  const url = `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srnamespace=6&srlimit=1&format=json`;
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  const data = await res.json();
  return data.query?.searchinfo?.totalhits || 0;
}

async function fetchCommonsPage(query, offset, batchSize = 50) {
  const url =
    `https://commons.wikimedia.org/w/api.php?action=query&generator=search` +
    `&gsrsearch=${encodeURIComponent(query)}&gsrnamespace=6` +
    `&gsrlimit=${batchSize}&gsroffset=${offset}` +
    `&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=560&format=json`;
  const res = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!res.ok) return { pages: [], nextOffset: null };
  const data = await res.json();
  return {
    pages: Object.values(data.query?.pages || {}),
    nextOffset: data.continue?.gsroffset ?? null,
  };
}

async function runStatus() {
  const state = loadState();
  const artworks = JSON.parse(fs.readFileSync(ARTWORKS_PATH, 'utf8'));

  console.log('\nRefreshing live archive totals from Wikimedia Commons...\n');
  for (const src of SOURCES) {
    const totalHits = await fetchTotalHits(src.query);
    if (!state.sources[src.id]) {
      state.sources[src.id] = {
        name: src.name,
        totalHits,
        offset: 0,
        imported: 0,
        exhausted: totalHits === 0,
        lastRunAt: null,
      };
    } else {
      state.sources[src.id].name = src.name;
      state.sources[src.id].totalHits = totalHits;
      if (state.sources[src.id].offset < totalHits) {
        state.sources[src.id].exhausted = false;
      }
    }
    await new Promise((r) => setTimeout(r, 120));
  }
  saveState(state);

  const header = `${'Source ID'.padEnd(22)} ${'Status'.padEnd(15)} ${'Scanned'.padEnd(14)} ${'Imported'.padEnd(10)} Name`;
  console.log(header);
  console.log('-'.repeat(header.length + 28));

  let exhaustedCount = 0;
  for (const src of SOURCES) {
    const s = state.sources[src.id];
    const isDone = s.exhausted || s.offset >= s.totalHits;
    if (isDone) exhaustedCount++;
    const statusLabel = isDone ? 'COMPLETE' : 'MORE AVAILABLE';
    const progress = `${Math.min(s.offset, s.totalHits)}/${s.totalHits}`;
    console.log(
      `${src.id.padEnd(22)} ${statusLabel.padEnd(15)} ${progress.padEnd(14)} ${String(s.imported).padEnd(10)} ${src.name}`
    );
  }

  console.log('\n--- Overall Catalog Status ---');
  console.log(`Total verified artworks: ${artworks.length}`);
  console.log(`Permanently pruned URLs: ${state.prunedUrls.length}`);
  console.log(`Sources exhausted:       ${exhaustedCount}/${SOURCES.length}`);
}

function runPrune(idsToPrune) {
  if (idsToPrune.length === 0) {
    console.error('Usage: npm run harvest:prune -- art-123 art-456');
    process.exit(1);
  }
  const state = loadState();
  const artworks = JSON.parse(fs.readFileSync(ARTWORKS_PATH, 'utf8'));
  const pruneSet = new Set(idsToPrune);
  const prunedUrlSet = new Set(state.prunedUrls || []);

  const kept = [];
  let removedCount = 0;

  for (const art of artworks) {
    if (pruneSet.has(art.id)) {
      prunedUrlSet.add(art.sourceUrl);
      const imgPath = path.join(ROOT, 'public', art.thumbnailUrl.replace(/^\/+/, ''));
      if (fs.existsSync(imgPath)) fs.unlinkSync(imgPath);
      console.log(`Pruned ${art.id} ("${art.title}") -> blocklisted ${art.sourceUrl}`);
      removedCount++;
    } else {
      kept.push(art);
    }
  }

  state.prunedUrls = [...prunedUrlSet];
  fs.writeFileSync(ARTWORKS_PATH, JSON.stringify(kept, null, 2) + '\n', 'utf8');
  saveState(state);
  console.log(`\nRemoved ${removedCount} artwork(s). Catalog size: ${kept.length}. Blocklist size: ${state.prunedUrls.length}.`);
}

async function runHarvest({ limit, onlySource }) {
  const state = loadState();
  const existing = JSON.parse(fs.readFileSync(ARTWORKS_PATH, 'utf8'));
  const saints = JSON.parse(fs.readFileSync(SAINTS_PATH, 'utf8'));
  const validSaintIds = new Set(saints.map((s) => s.id));

  const seenUrls = new Set([...existing.map((a) => a.sourceUrl), ...(state.prunedUrls || [])]);
  let nextNum =
    [...existing, ...JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data/import-queue.json'), 'utf8'))].reduce((max, a) => {
      const m = a.id.match(/^art-(\d+)$/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0) + 1;

  const added = [];
  const targetSources = onlySource
    ? SOURCES.filter((s) => s.id === onlySource)
    : SOURCES;

  if (targetSources.length === 0) {
    console.error(`Unknown source ID "${onlySource}". Run "npm run harvest:status" to list valid source IDs.`);
    process.exit(1);
  }

  for (const src of targetSources) {
    if (added.length >= limit) break;

    const totalHits = await fetchTotalHits(src.query);
    if (!state.sources[src.id]) {
      state.sources[src.id] = {
        name: src.name,
        totalHits,
        offset: 0,
        imported: 0,
        exhausted: false,
        lastRunAt: null,
      };
    }
    const srcState = state.sources[src.id];
    srcState.totalHits = totalHits;
    if (srcState.exhausted && srcState.offset >= totalHits) {
      console.log(`[SKIP] ${src.id} — already COMPLETE (${srcState.offset}/${totalHits})`);
      continue;
    }

    console.log(`\n=== Resuming ${src.id} (${src.name}) from offset ${srcState.offset}/${totalHits} ===`);

    // Cap per-source additions in a multi-source run so all sources stay balanced
    const perSourceCap = onlySource ? limit : Math.max(15, Math.ceil(limit / 5));
    let addedFromSrc = 0;

    while (added.length < limit && addedFromSrc < perSourceCap) {
      const { pages, nextOffset } = await fetchCommonsPage(src.query, srcState.offset, 50);
      if (pages.length === 0) {
        srcState.exhausted = true;
        srcState.offset = totalHits;
        break;
      }

      const candidates = [];
      for (const p of pages) {
        const fileTitle = p.title || '';
        if (EXCLUDE_TITLE_RE.test(fileTitle)) continue;
        if (src.requireTitleMatch && !src.requireTitleMatch.test(fileTitle)) continue;

        const info = p.imageinfo?.[0];
        if (!info || !info.descriptionurl) continue;
        if (seenUrls.has(info.descriptionurl)) continue;
        if (!/^image\/(jpeg|png)$/i.test(info.mime || '')) continue;

        const meta = info.extmetadata || {};
        const rawLic = stripHtml(meta.LicenseShortName?.value || '');
        if (!rawLic || !src.allowedLicenses.test(rawLic)) continue;

        seenUrls.add(info.descriptionurl);
        candidates.push({ fileTitle, info, meta, rawLic });
      }

      for (let i = 0; i < candidates.length; i += 3) {
        if (added.length >= limit || addedFromSrc >= perSourceCap) break;
        const chunk = candidates.slice(i, i + 3);
        await Promise.all(
          chunk.map(async ({ fileTitle, info, meta, rawLic }) => {
            if (added.length >= limit || addedFromSrc >= perSourceCap) return;
            const imgUrl = info.thumburl || info.url;
            if (!imgUrl) return;
            try {
              const imgRes = await fetch(imgUrl, {
                headers: { 'User-Agent': UA },
                signal: AbortSignal.timeout(15000),
              });
              if (!imgRes.ok) return;
              const buf = Buffer.from(await imgRes.arrayBuffer());
              if (buf.length < 4000) return;

              const id = `art-${String(nextNum++).padStart(3, '0')}`;
              fs.writeFileSync(path.join(OUT_DIR, `${id}.jpg`), buf);

              const title = cleanTitle(fileTitle);
              const type = classifyType(title, src.defaultType);
              const region = src.defaultRegion;
              const descText = stripHtml(meta.ImageDescription?.value || '');
              let saintId = classifySaintId(title, descText, type, region);
              if (!validSaintIds.has(saintId)) saintId = 'devotional-saints';

              const license = rawLic.toLowerCase().includes('cc0')
                ? 'CC0 1.0'
                : rawLic.toLowerCase().includes('public domain')
                ? 'Public Domain'
                : rawLic;

              const authorMeta = stripHtml(meta.Artist?.value || '').slice(0, 80);
              const artist = /Miguel Cabrera/i.test(title)
                ? 'Miguel Cabrera'
                : /P[aá]ez/i.test(title)
                ? 'José de Páez'
                : /Juan Correa/i.test(title)
                ? 'Juan Correa'
                : /Villalpando/i.test(title)
                ? 'Cristóbal de Villalpando'
                : /Holgu[ií]n/i.test(title)
                ? 'Melchor Pérez de Holguín'
                : /Calamarca/i.test(title)
                ? 'Master of Calamarca (Bolivia)'
                : authorMeta || (type === 'peruvian-retablo' ? 'Ayacucho Artisan (Peru)' : 'Anonymous');

              const era = /Miguel Cabrera|P[aá]ez|Calamarca|Holgu[ií]n/i.test(artist)
                ? '18th century'
                : /Juan Correa|Villalpando/i.test(artist)
                ? '17th–18th century'
                : type === 'peruvian-retablo'
                ? '20th–21st century'
                : '18th–19th century';

              const medium =
                type === 'peruvian-retablo'
                  ? 'Polychrome sculpted figures in painted wood box (Retablo Ayacuchano)'
                  : type === 'santo'
                  ? 'Carved polychrome wood bulto'
                  : /oil on tin/i.test(title)
                  ? 'Oil on tinplate (lámina)'
                  : /oil on copper/i.test(title)
                  ? 'Oil on copper plate'
                  : region === 'Other Latino'
                  ? 'Oil and gold leaf on canvas (Andean Colonial)'
                  : 'Oil devotional painting / retablo';

              const creditSuffix =
                !/public domain|cc0/i.test(license) && authorMeta
                  ? ` Credit: ${authorMeta}.`
                  : '';
              const citation = `${artist}, "${title}," ${era}, ${medium}. ${src.sourceLabel}.${creditSuffix} ${license} via Wikimedia Commons.`;
              const description =
                descText && descText.length > 20 && descText.length < 320
                  ? descText
                  : `${title} — ${medium} (${src.sourceLabel}).`;

              added.push({
                id,
                saintId,
                title,
                type,
                region,
                thumbnailUrl: `/images/artworks/${id}.jpg`,
                fullImageUrl: `/images/artworks/${id}.jpg`,
                medium,
                era,
                artist,
                sourceName: src.sourceLabel,
                sourceUrl: info.descriptionurl,
                license,
                citation,
                description,
              });
              addedFromSrc++;
              srcState.imported++;
              console.log(`  + ${id}.jpg (${Math.round(buf.length / 1024)} KB) [${type}/${region}/${saintId}] ${title.slice(0, 50)}`);
            } catch {
              // ignore transient download error
            }
          })
        );
        await new Promise((r) => setTimeout(r, 200));
      }

      if (nextOffset === null || nextOffset >= totalHits) {
        srcState.offset = totalHits;
        srcState.exhausted = true;
        break;
      } else {
        srcState.offset = nextOffset;
      }
    }

    srcState.lastRunAt = new Date().toISOString();
    saveState(state);
  }

  added.sort((a, b) => Number(a.id.slice(4)) - Number(b.id.slice(4)));
  const combined = [...existing, ...added];
  fs.writeFileSync(ARTWORKS_PATH, JSON.stringify(combined, null, 2) + '\n', 'utf8');
  saveState(state);

  const byType = combined.reduce((acc, a) => ((acc[a.type] = (acc[a.type] || 0) + 1), acc), {});
  const byRegion = combined.reduce((acc, a) => ((acc[a.region] = (acc[a.region] || 0) + 1), acc), {});
  console.log(`\nHarvest batch finished! Added ${added.length} new artworks. Total catalog: ${combined.length}`);
  console.log('By type:', byType);
  console.log('By region:', byRegion);
}

// CLI dispatch
const args = process.argv.slice(2);
if (args.includes('--status')) {
  runStatus().catch((err) => {
    console.error(err);
    process.exit(1);
  });
} else if (args.includes('--prune')) {
  const idx = args.indexOf('--prune');
  runPrune(args.slice(idx + 1));
} else {
  const limitIdx = args.indexOf('--limit');
  const limit = limitIdx !== -1 ? Math.max(1, Number(args[limitIdx + 1]) || 100) : 100;
  const srcIdx = args.indexOf('--source');
  const onlySource = srcIdx !== -1 ? args[srcIdx + 1] : null;
  runHarvest({ limit, onlySource }).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
