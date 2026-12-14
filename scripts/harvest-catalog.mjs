#!/usr/bin/env node
/**
 * Bulk open-access harvester for the Santos & Retablos Pictorial Directory.
 *
 * Queries Wikimedia Commons across curated devotional-art sources:
 * - National Gallery of Art (Index of American Design: New Mexico Bultos, Retablos, Santos)
 * - WPA Portfolio "Spanish Colonial Designs of New Mexico" (devotional plates)
 * - Mexican Ex-Voto & Retablo collections (Museo Amparo, Museo del Tepozán, Wikimedia Commons)
 * - Peruvian Retablos Ayacuchanos
 * - Cuzco / Andean Colonial devotional panels
 *
 * Deduplicates by sourceUrl, downloads optimized 640px JPEGs locally into
 * public/images/artworks/, and appends full archival citations to src/data/artworks.json.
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

const UA = 'SantosDirectoryBot/1.0 (https://github.com/thecorcoran/santos)';

// Exclude non-artwork files, buildings, maps, street scenes, furniture/textiles, etc.
const EXCLUDE_TITLE_RE =
  /\.(pdf|djvu|svg|ogg|webm|mp4)$|National Gallery of Australia|street scene|Santo, Texas|Palo Santo Cafe|aeropuerto|facade|shop exterior|Huaca El Retablo|Enfrentamientos|alcaldesa|Buckskin|Chest|Chair|Table|Bench|Door|Bed|Blanket|Colcha|Embroidery|Tin |Candlestick|Sconce|Lantern|Chandelier|Key|Lock|Iron|Spur|Bridle|Saddle|Weaving|Textile|Pottery|Jar|Bowl|Basket|Frame Only|Border Design|Miscellaneous Design|Ornament|Scroll|Motif|Floral Design|Altar Cloth|Vestment|Cope|Chasuble|Kenia OS|Cathedral|Church|Basilica|Interior|Exterior|Plano |Dama principal/i;

const SOURCES = [
  {
    name: 'NGA New Mexico Bultos',
    query: 'intitle:Bulto intitle:NGA',
    limit: 60,
    defaultType: 'santo',
    defaultRegion: 'New Mexico',
    sourceLabel: 'National Gallery of Art (Index of American Design)',
    allowedLicenses: /public domain|cc0/i,
  },
  {
    name: 'NGA New Mexico Retablos',
    query: 'intitle:Retablo intitle:NGA',
    limit: 50,
    defaultType: 'retablo',
    defaultRegion: 'New Mexico',
    sourceLabel: 'National Gallery of Art (Index of American Design)',
    allowedLicenses: /public domain|cc0/i,
  },
  {
    name: 'NGA New Mexico Santos',
    query: 'intitle:Santo intitle:NGA',
    limit: 65,
    defaultType: 'santo',
    defaultRegion: 'New Mexico',
    sourceLabel: 'National Gallery of Art (Index of American Design)',
    allowedLicenses: /public domain|cc0/i,
  },
  {
    name: 'NGA Spanish Colonial Designs of New Mexico',
    query: '"Spanish Colonial Designs of New Mexico" NGA',
    limit: 130,
    defaultType: 'retablo',
    defaultRegion: 'New Mexico',
    sourceLabel: 'National Gallery of Art (Spanish Colonial Designs of New Mexico)',
    allowedLicenses: /public domain|cc0/i,
    requireTitleMatch:
      /Saint|St\.|San |Santa |Santo|Bulto|Retablo|Christ|Cristo|Virgin|Madonna|Guadalupe|Sacred Heart|Annunciation|Crucif|Altar|Angel|Archangel|Holy|Joseph|Michael|Anthony|Francis|Rita|Barbara|Roch|Acacius|Cross|Trinity|Mater/i,
  },
  {
    name: 'Peruvian Retablos Ayacuchanos',
    query: 'retablo ayacuchano',
    limit: 45,
    defaultType: 'peruvian-retablo',
    defaultRegion: 'Other Latino',
    sourceLabel: 'Wikimedia Commons (Peruvian Folk Art Archive)',
    allowedLicenses: /public domain|cc0|cc by/i,
    requireTitleMatch: /retablo|ayacucho|nacimiento|belen|navide/i,
  },
  {
    name: 'Mexican Ex-Votos — Museo Amparo (Puebla)',
    query: 'exvoto "museo amparo"',
    limit: 45,
    defaultType: 'retablo',
    defaultRegion: 'Mexico',
    sourceLabel: 'Museo Amparo, Puebla (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0|cc by/i,
  },
  {
    name: 'Mexican Ex-Votos — Museo del Tepozán',
    query: '"Exvotos en el Museo del Tepozán"',
    limit: 25,
    defaultType: 'retablo',
    defaultRegion: 'Mexico',
    sourceLabel: 'Museo del Tepozán, Mexico (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0|cc by/i,
  },
  {
    name: 'Mexican Ex-Voto Retablos (General)',
    query: 'intitle:Exvoto Mexico OR intitle:Ex-voto Mexico',
    limit: 50,
    defaultType: 'retablo',
    defaultRegion: 'Mexico',
    sourceLabel: 'Wikimedia Commons (Mexican Ex-Voto Archive)',
    allowedLicenses: /public domain|cc0|cc by/i,
  },
  {
    name: 'Mexican Tin Retablos (General)',
    query: 'intitle:Retablo intitle:Mexico',
    limit: 40,
    defaultType: 'retablo',
    defaultRegion: 'Mexico',
    sourceLabel: 'Wikimedia Commons (Mexican Retablo Archive)',
    allowedLicenses: /public domain|cc0|cc by/i,
  },
];

function stripHtml(str = '') {
  return String(str).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

function classifySaintId(text, defaultType, defaultRegion) {
  const t = text.toLowerCase();
  if (/santa rita|saint rita|st\.?\s*rita/.test(t)) return 'st-rita';
  if (/guadalupe|guadaloupe/.test(t)) return 'our-lady-of-guadalupe';
  if (/atocha|ni[ñn]o de atocha|christ child/.test(t)) return 'santo-nino-de-atocha';
  if (/san jos[eé]|saint joseph|st\.?\s*joseph|holy family|sagrada familia|nativity|nacimiento|navide/.test(t)) return 'san-jose';
  if (/san francisco|saint francis|st\.?\s*francis|friar/.test(t)) return 'st-francis-of-assisi';
  if (/san miguel|saint michael|st\.?\s*michael|archangel/.test(t)) return 'san-miguel-arcangel';
  if (/san antonio|saint anthony|st\.?\s*anthony/.test(t)) return 'san-antonio';
  if (/san isidro|san ysidro|saint isidore/.test(t)) return 'san-isidro-labrador';
  if (/santiago|saint james|st\.?\s*james/.test(t)) return 'santiago';
  if (/santa b[aá]rbara|saint barbara|st\.?\s*barbara/.test(t)) return 'santa-barbara';
  if (/dolores|sorrows|dolorosa|pieta|pity|encuentro/.test(t)) return 'our-lady-of-sorrows';
  if (/carmen|carmel|purgatory|animas/.test(t)) return 'our-lady-of-mount-carmel';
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
  if (/nepomuceno|nepomucene/.test(t)) return 'san-juan-nepomuceno';
  if (/vicente ferrer|vincent ferrer/.test(t)) return 'san-vicente-ferrer';
  if (/pascual|paschal/.test(t)) return 'san-pascual-bailon';
  if (/gertrudis|gertrude/.test(t)) return 'santa-gertrudis';
  if (/eduviges|hedwig/.test(t)) return 'santa-eduviges';
  if (/camilo|camillus/.test(t)) return 'san-camilo';
  if (/domingo|dominic/.test(t)) return 'santo-domingo';
  if (/rafael|raphael/.test(t)) return 'san-rafael';
  if (/longino|longinus/.test(t)) return 'san-longino';
  if (/procopio|procopius/.test(t)) return 'san-procopio';
  if (/ver[oó]nica|veronica|rostro/.test(t)) return 'santa-veronica';
  if (/sacred heart|coraz[oó]n|cristo|christo|christ|jes[uú]s|crucif|se[ñn]or|senor|resurrecci|pasi[oó]n|cross|cruz|trinity|trinidad/.test(t)) return 'sacred-heart';
  if (/virgin|virgen|madonna|our lady|nuestra se[ñn]ora|mar[ií]a|annunciation/.test(t)) return 'marian-devotion';
  if (defaultType === 'peruvian-retablo') return 'ayacucho-folk';
  if (/ex-?voto/.test(t)) return 'mexican-exvoto';
  if (defaultRegion === 'Mexico') return 'mexican-exvoto';
  return 'devotional-saints';
}

function classifyType(title, defaultType) {
  const t = title.toLowerCase();
  if (defaultType === 'peruvian-retablo') return 'peruvian-retablo';
  if (/bulto|statue|polychromed wooden figure/.test(t)) return 'santo';
  if (/retablo|ex-?voto|altar panel|lunette/.test(t)) return 'retablo';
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

function extractNgaArtistAndEra(title) {
  // e.g. "Maude Valle, Santo, 1936, NGA 19026"
  const m = title.match(/^([^,]+),\s*(.+?),\s*((?:c\.\s*)?\d{4}(?:[-–]\d{4})?),\s*(NGA\s*\d+)$/i);
  if (m) {
    return {
      artist: `${m[1].trim()} (Index of American Design)`,
      cleanArtworkTitle: m[2].trim(),
      era: `${m[3].trim()} (after historic New Mexico work)`,
      sourceName: `National Gallery of Art (${m[4].trim()})`,
    };
  }
  return null;
}

async function queryCommonsPaginated(searchQuery, maxResults) {
  const results = [];
  let offset = 0;

  while (results.length < maxResults) {
    const batchSize = Math.min(50, maxResults - results.length);
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search` +
      `&gsrsearch=${encodeURIComponent(searchQuery)}&gsrnamespace=6` +
      `&gsrlimit=${batchSize}&gsroffset=${offset}` +
      `&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=640&format=json`;

    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!res.ok) break;
    const data = await res.json();
    const pages = Object.values(data.query?.pages || {});
    if (pages.length === 0) break;

    results.push(...pages);
    if (!data.continue?.gsroffset) break;
    offset = data.continue.gsroffset;
    await new Promise((r) => setTimeout(r, 250));
  }

  return results;
}

async function main() {
  const existing = JSON.parse(fs.readFileSync(ARTWORKS_PATH, 'utf8'));
  const saints = JSON.parse(fs.readFileSync(SAINTS_PATH, 'utf8'));
  const validSaintIds = new Set(saints.map((s) => s.id));

  const seenUrls = new Set(existing.map((a) => a.sourceUrl));
  const seenNgaPlates = new Set(
    existing.map((a) => {
      const m = a.title?.match(/Plate\s+\d+\s*[-—]\s*[^(-]+/i);
      return m ? m[0].toLowerCase().trim() : null;
    }).filter(Boolean)
  );

  let nextNum =
    existing.reduce((max, a) => {
      const m = a.id.match(/^art-(\d+)$/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0) + 1;

  const added = [];
  const TARGET_NEW = 210;

  for (const src of SOURCES) {
    if (added.length >= TARGET_NEW) break;
    console.log(`\n=== Harvesting: ${src.name} ===`);
    const pages = await queryCommonsPaginated(src.query, src.limit);
    console.log(`  Found ${pages.length} candidate files`);

    for (const p of pages) {
      if (added.length >= TARGET_NEW) break;
      const fileTitle = p.title || '';
      if (EXCLUDE_TITLE_RE.test(fileTitle)) continue;
      if (src.requireTitleMatch && !src.requireTitleMatch.test(fileTitle)) continue;

      const info = p.imageinfo?.[0];
      if (!info || !info.descriptionurl) continue;
      if (seenUrls.has(info.descriptionurl)) continue;

      const mime = info.mime || '';
      if (!/^image\/(jpeg|png|tiff)$/i.test(mime)) continue;

      const meta = info.extmetadata || {};
      const rawLic = stripHtml(meta.LicenseShortName?.value || '');
      if (!rawLic || !src.allowedLicenses.test(rawLic)) continue;

      const rawCleanTitle = cleanTitle(fileTitle);

      // Avoid adding duplicate screenprint impressions of the exact same NGA portfolio plate
      const plateMatch = rawCleanTitle.match(/Plate\s+\d+\s*[-—]\s*[^(-]+/i);
      if (plateMatch) {
        const key = plateMatch[0].toLowerCase().trim();
        if (seenNgaPlates.has(key)) continue;
        seenNgaPlates.add(key);
      }

      const imgUrl = info.thumburl || info.url;
      if (!imgUrl) continue;

      let buf;
      try {
        const imgRes = await fetch(imgUrl, {
          headers: { 'User-Agent': UA },
          signal: AbortSignal.timeout(15000),
        });
        if (!imgRes.ok) continue;
        buf = Buffer.from(await imgRes.arrayBuffer());
        if (buf.length < 4000) continue;
      } catch {
        continue;
      }

      const id = `art-${String(nextNum).padStart(3, '0')}`;
      fs.writeFileSync(path.join(OUT_DIR, `${id}.jpg`), buf);

      const type = classifyType(rawCleanTitle, src.defaultType);
      const region = src.defaultRegion;
      const descText = stripHtml(meta.ImageDescription?.value || '');
      let saintId = classifySaintId(`${rawCleanTitle} ${descText}`, type, region);
      if (!validSaintIds.has(saintId)) saintId = 'devotional-saints';

      const ngaParsed = extractNgaArtistAndEra(rawCleanTitle);
      const license = rawLic.toLowerCase().includes('cc0')
        ? 'CC0 1.0'
        : rawLic.toLowerCase().includes('public domain')
        ? 'Public Domain'
        : rawLic;

      const authorMeta = stripHtml(meta.Artist?.value || '').slice(0, 80);
      const artist = ngaParsed
        ? ngaParsed.artist
        : type === 'peruvian-retablo'
        ? 'Ayacucho Artisan (Peru)'
        : region === 'Mexico'
        ? 'Anonymous (Mexican folk artist)'
        : authorMeta || 'Anonymous';

      const title = ngaParsed ? ngaParsed.cleanArtworkTitle : rawCleanTitle;
      const era = ngaParsed
        ? ngaParsed.era
        : type === 'peruvian-retablo'
        ? '20th–21st century'
        : '19th–20th century';
      const sourceName = ngaParsed ? ngaParsed.sourceName : src.sourceLabel;

      const medium =
        type === 'peruvian-retablo'
          ? 'Polychrome sculpted figures in painted wood box (Retablo Ayacuchano)'
          : type === 'santo'
          ? 'Carved polychrome wood bulto'
          : region === 'Mexico'
          ? 'Oil on tinplate (retablo / ex-voto)'
          : 'Painted wooden retablo (Index of American Design)';

      const creditSuffix =
        !/public domain|cc0/i.test(license) && authorMeta
          ? ` Credit: ${authorMeta}.`
          : '';
      const citation = `${artist}, "${title}," ${era}, ${medium}. ${sourceName}.${creditSuffix} ${license} via Wikimedia Commons.`;

      const description =
        descText && descText.length > 20 && descText.length < 320
          ? descText
          : `${title} — ${medium} from the ${region} devotional tradition (${sourceName}).`;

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
        sourceName,
        sourceUrl: info.descriptionurl,
        license,
        citation,
        description,
      });

      seenUrls.add(info.descriptionurl);
      nextNum++;
      console.log(`  + ${id}.jpg (${Math.round(buf.length / 1024)} KB) [${type}/${region}/${saintId}] ${title.slice(0, 55)}`);
      await new Promise((r) => setTimeout(r, 220));
    }
  }

  const combined = [...existing, ...added];
  fs.writeFileSync(ARTWORKS_PATH, JSON.stringify(combined, null, 2) + '\n', 'utf8');
  console.log(`\nHarvest complete! Added ${added.length} new artworks. Total catalog size: ${combined.length}`);
}

main().catch((err) => {
  console.error('Harvester failed:', err);
  process.exit(1);
});
