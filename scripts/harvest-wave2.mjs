#!/usr/bin/env node
/**
 * Wave 2 Bulk Open-Access Harvester for Santos & Retablos Pictorial Directory.
 *
 * Pulls 300+ additional verified devotional artworks across:
 * - New Spanish devotional masters (Miguel Cabrera, José de Páez, Juan Correa, Cristóbal de Villalpando)
 * - Mexican oil-on-tin retablos & ex-votos
 * - Andean Ángeles Arcabuceros (Master of Calamarca), Cuzco & Quito Schools, Melchor Pérez de Holguín
 * - Brooklyn Museum Andean/Colonial collection & Museo de Arte de Lima (MALI)
 * - Additional NGA New Mexico carved bultos, crucifixes & retablos
 * - Additional Peruvian Retablos Ayacuchanos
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

const EXCLUDE_TITLE_RE =
  /\.(pdf|djvu|svg|ogg|webm|mp4|tif|tiff)$|National Gallery of Australia|street scene|Santo, Texas|Palo Santo|aeropuerto|facade|shop exterior|Huaca El Retablo|Enfrentamientos|alcaldesa|Buckskin|Chest|Chair|Table|Bench|Door|Bed|Blanket|Colcha|Embroidery|Candlestick|Sconce|Lantern|Chandelier|Key|Lock|Iron|Spur|Bridle|Saddle|Weaving|Textile|Pottery|Jar|Bowl|Basket|Frame Only|Border Design|Miscellaneous Design|Ornament|Scroll|Motif|Floral Design|Altar Cloth|Vestment|Cope|Chasuble|Kenia OS|Cathedral|Church|Basilica|Interior|Exterior|Plano |Dama principal|Casta|De español|De mestizo|De indio|De mulato|De negro|De lobo|De coyote|Portrait of|Retrato de|Sor Juana|Viceroy|Virrey|Bishop|Obispo|Archbishop|Arzobispo|Map of|Mapa |Signature|Firma |Plaque|Placa |Tomb|Tumba|Street|Calle|Plaza|Museum|Museo exterior|Sabine Hills|Rocca Santo|Civitella|Campo Santo|Todos os Santos|Castle Sant/i;

const SOURCES = [
  {
    name: 'Andean Ángeles Arcabuceros & Master of Calamarca',
    query: '"Master of Calamarca" OR "arcabucero" OR "Arcángel" Bolivia OR Peru',
    limit: 40,
    maxAdd: 28,
    defaultType: 'retablo',
    defaultRegion: 'Other Latino',
    sourceLabel: 'Andean Colonial Archive (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0/i,
    requireTitleMatch: /angel|arc[aá]ngel|calamarca|arcabucero|michael|miguel|gabriel|rafael|raphael|uriel|barachiel|jehudiel|sealtiel|asiel|letiel|alamiel/i,
  },
  {
    name: 'Brooklyn Museum — Colonial Peruvian & Andean Devotional Art',
    query: '"Brooklyn Museum" Peru OR Cuzco Virgin OR Saint OR Archangel OR Christ OR Mary OR Joseph',
    limit: 55,
    maxAdd: 35,
    defaultType: 'retablo',
    defaultRegion: 'Other Latino',
    sourceLabel: 'Brooklyn Museum (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0/i,
    requireTitleMatch: /Virgin|Saint|St\.|San |Santa |Archangel|Angel|Christ|Jesus|Mary|Joseph|Nativity|Annunciation|Crucifix|Madonna|Trinity|Adoration|Flight|Coronation|Assumption|Immaculate|Rosary|Sorrow|Dolorosa|Guadalupe/i,
  },
  {
    name: 'Museo de Arte de Lima (MALI) — Colonial Devotional Art',
    query: '"Museo de Arte de Lima" Virgen OR San OR Santa OR Cristo OR Arcángel',
    limit: 60,
    maxAdd: 35,
    defaultType: 'retablo',
    defaultRegion: 'Other Latino',
    sourceLabel: 'Museo de Arte de Lima — MALI (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0|cc by/i,
    requireTitleMatch: /Virgen|San |Santa |Cristo|Arc[aá]ngel|Jes[uú]s|Inmaculada|Dolorosa|Guadalupe|Trinidad|Anunciaci|Adoraci|Natividad|Sagrada Familia|Bulto|Retablo/i,
  },
  {
    name: 'Melchor Pérez de Holguín, Cuzco & Quito Schools',
    query: '"Melchor Pérez de Holguín" OR "Escuela cusqueña" OR "Escuela quiteña"',
    limit: 60,
    maxAdd: 35,
    defaultType: 'retablo',
    defaultRegion: 'Other Latino',
    sourceLabel: 'Andean Colonial School (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0|cc by/i,
    requireTitleMatch: /Virgen|Virgin|San |Santa |Saint|Cristo|Christ|Arc[aá]ngel|Angel|Jes[uú]s|Inmaculada|Dolorosa|Trinidad|Sagrada|Natividad|Piedad|Bulto|Escultura/i,
  },
  {
    name: 'Mexican Oil-on-Tin Retablos',
    query: '"oil on tin" retablo OR Mexico OR saint OR Virgin',
    limit: 70,
    maxAdd: 45,
    defaultType: 'retablo',
    defaultRegion: 'Mexico',
    sourceLabel: 'Mexican Folk Retablo Archive (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0|cc by/i,
  },
  {
    name: 'Mexican Ex-Voto Paintings',
    query: 'exvoto Mexico OR "ex-voto" Mexico',
    limit: 75,
    maxAdd: 40,
    defaultType: 'retablo',
    defaultRegion: 'Mexico',
    sourceLabel: 'Mexican Ex-Voto Archive (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0|cc by/i,
    requireTitleMatch: /exvoto|ex-voto|retablo|milagro|virgen|se[ñn]or|san |santa /i,
  },
  {
    name: 'Miguel Cabrera — New Spain Devotional Works',
    query: 'intitle:"Miguel Cabrera"',
    limit: 70,
    maxAdd: 40,
    defaultType: 'retablo',
    defaultRegion: 'Mexico',
    sourceLabel: 'New Spain Colonial Archive — Miguel Cabrera (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0/i,
    requireTitleMatch: /Virgen|Virgin|Guadalupe|San |Santa |Saint|Cristo|Christ|Trinidad|Trinity|Inmaculada|Dolorosa|Luz|Refugio|Carmen|Rosario|Anunciaci|Sagrada|Coraz[oó]n|Apocalipsis|Ni[ñn]o/i,
  },
  {
    name: 'José de Páez — New Spain Devotional Works',
    query: 'intitle:"Páez" OR intitle:"Paez" Virgen OR San OR Santa OR Guadalupe OR Cristo OR Virgin OR Saint',
    limit: 60,
    maxAdd: 30,
    defaultType: 'retablo',
    defaultRegion: 'Mexico',
    sourceLabel: 'New Spain Colonial Archive — José de Páez (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0/i,
    requireTitleMatch: /P[aá]ez/i,
  },
  {
    name: 'Juan Correa — New Spain Devotional Works',
    query: 'intitle:"Juan Correa"',
    limit: 60,
    maxAdd: 30,
    defaultType: 'retablo',
    defaultRegion: 'Mexico',
    sourceLabel: 'New Spain Colonial Archive — Juan Correa (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0/i,
    requireTitleMatch: /Virgen|Virgin|Guadalupe|San |Santa |Saint|Cristo|Christ|Trinidad|Inmaculada|Dolorosa|Apocalipsis|Asunci|Anunciaci|Natividad|Adoraci|Arc[aá]ngel|Ni[ñn]o|Pascua/i,
  },
  {
    name: 'Cristóbal de Villalpando — New Spain Devotional Works',
    query: 'intitle:"Villalpando"',
    limit: 60,
    maxAdd: 30,
    defaultType: 'retablo',
    defaultRegion: 'Mexico',
    sourceLabel: 'New Spain Colonial Archive — Cristóbal de Villalpando (via Wikimedia Commons)',
    allowedLicenses: /public domain|cc0/i,
    requireTitleMatch: /Virgen|Virgin|Guadalupe|San |Santa |Saint|Cristo|Christ|Trinidad|Inmaculada|Dolorosa|Anunciaci|Transfiguraci|Apocalipsis|Arc[aá]ngel|Miguel|Jos[eé]|Francisco/i,
  },
  {
    name: 'NGA New Mexico Carved Bultos, Crucifixes & Altar Art',
    query: 'intitle:NGA intitle:Crucifix OR intitle:NGA intitle:"New Mexico"',
    limit: 70,
    maxAdd: 35,
    defaultType: 'santo',
    defaultRegion: 'New Mexico',
    sourceLabel: 'National Gallery of Art (Index of American Design)',
    allowedLicenses: /public domain|cc0/i,
    requireTitleMatch: /Crucifix|Cristo|Christ|Santo|Bulto|Retablo|Altar|Saint|St\.|San |Santa |Virgin|Madonna|Angel|Cross/i,
  },
  {
    name: 'Peruvian Retablos Ayacuchanos (Additional)',
    query: 'intitle:Retablo Peru OR intitle:Retablo Ayacucho OR intitle:Retablo Huamanga',
    limit: 45,
    maxAdd: 25,
    defaultType: 'peruvian-retablo',
    defaultRegion: 'Other Latino',
    sourceLabel: 'Wikimedia Commons (Peruvian Folk Art Archive)',
    allowedLicenses: /public domain|cc0|cc by/i,
    requireTitleMatch: /retablo/i,
  },
];

function stripHtml(str = '') {
  return String(str).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

function classifySaintId(text, defaultType, defaultRegion) {
  const t = text.toLowerCase();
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
  if (/dolores|sorrows|dolorosa|pieta|piedad|pity|encuentro/.test(t)) return 'our-lady-of-sorrows';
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

async function queryCommonsPaginated(searchQuery, maxResults) {
  const results = [];
  let offset = 0;

  while (results.length < maxResults) {
    const batchSize = Math.min(50, maxResults - results.length);
    const url =
      `https://commons.wikimedia.org/w/api.php?action=query&generator=search` +
      `&gsrsearch=${encodeURIComponent(searchQuery)}&gsrnamespace=6` +
      `&gsrlimit=${batchSize}&gsroffset=${offset}` +
      `&prop=imageinfo&iiprop=url|extmetadata|mime&iiurlwidth=560&format=json`;

    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (!res.ok) break;
    const data = await res.json();
    const pages = Object.values(data.query?.pages || {});
    if (pages.length === 0) break;

    results.push(...pages);
    if (!data.continue?.gsroffset) break;
    offset = data.continue.gsroffset;
    await new Promise((r) => setTimeout(r, 200));
  }

  return results;
}

async function main() {
  const existing = JSON.parse(fs.readFileSync(ARTWORKS_PATH, 'utf8'));
  const saints = JSON.parse(fs.readFileSync(SAINTS_PATH, 'utf8'));
  const validSaintIds = new Set(saints.map((s) => s.id));

  const seenUrls = new Set(existing.map((a) => a.sourceUrl));
  let nextNum =
    existing.reduce((max, a) => {
      const m = a.id.match(/^art-(\d+)$/);
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0) + 1;

  const added = [];
  const TARGET_NEW = 325;

  for (const src of SOURCES) {
    if (added.length >= TARGET_NEW) break;
    console.log(`\n=== Harvesting: ${src.name} ===`);
    const pages = await queryCommonsPaginated(src.query, src.limit);
    console.log(`  Found ${pages.length} candidate files`);

    let addedFromSrc = 0;
    const candidates = [];

    for (const p of pages) {
      const fileTitle = p.title || '';
      if (EXCLUDE_TITLE_RE.test(fileTitle)) continue;
      if (src.requireTitleMatch && !src.requireTitleMatch.test(fileTitle)) continue;

      const info = p.imageinfo?.[0];
      if (!info || !info.descriptionurl) continue;
      if (seenUrls.has(info.descriptionurl)) continue;

      const mime = info.mime || '';
      if (!/^image\/(jpeg|png)$/i.test(mime)) continue;

      const meta = info.extmetadata || {};
      const rawLic = stripHtml(meta.LicenseShortName?.value || '');
      if (!rawLic || !src.allowedLicenses.test(rawLic)) continue;

      seenUrls.add(info.descriptionurl);
      candidates.push({ fileTitle, info, meta, rawLic });
      if (candidates.length >= src.maxAdd) break;
    }

    // Download 3 at a time politely
    for (let i = 0; i < candidates.length; i += 3) {
      if (added.length >= TARGET_NEW || addedFromSrc >= src.maxAdd) break;
      const chunk = candidates.slice(i, i + 3);
      await Promise.all(
        chunk.map(async ({ fileTitle, info, meta, rawLic }) => {
          if (added.length >= TARGET_NEW || addedFromSrc >= src.maxAdd) return;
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

            const num = nextNum++;
            const id = `art-${String(num).padStart(3, '0')}`;
            fs.writeFileSync(path.join(OUT_DIR, `${id}.jpg`), buf);

            const title = cleanTitle(fileTitle);
            const type = classifyType(title, src.defaultType);
            const region = src.defaultRegion;
            const descText = stripHtml(meta.ImageDescription?.value || '');
            let saintId = classifySaintId(`${title} ${descText}`, type, region);
            if (!validSaintIds.has(saintId)) saintId = 'devotional-saints';

            const license = rawLic.toLowerCase().includes('cc0')
              ? 'CC0 1.0'
              : rawLic.toLowerCase().includes('public domain')
              ? 'Public Domain'
              : rawLic;

            const authorMeta = stripHtml(meta.Artist?.value || '').slice(0, 80);
            const artist =
              /Miguel Cabrera/i.test(title)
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

            const era =
              /Miguel Cabrera|P[aá]ez|Calamarca|Holgu[ií]n/i.test(artist)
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
            console.log(`  + ${id}.jpg (${Math.round(buf.length / 1024)} KB) [${type}/${region}/${saintId}] ${title.slice(0, 52)}`);
          } catch {
            // skip transient failures cleanly
          }
        })
      );
      await new Promise((r) => setTimeout(r, 250));
    }
  }

  // Sort newly added by numeric ID so artworks.json stays cleanly ordered
  added.sort((a, b) => Number(a.id.slice(4)) - Number(b.id.slice(4)));
  const combined = [...existing, ...added];
  fs.writeFileSync(ARTWORKS_PATH, JSON.stringify(combined, null, 2) + '\n', 'utf8');

  const byType = combined.reduce((acc, a) => ((acc[a.type] = (acc[a.type] || 0) + 1), acc), {});
  const byRegion = combined.reduce((acc, a) => ((acc[a.region] = (acc[a.region] || 0) + 1), acc), {});
  console.log(`\nWave 2 complete! Added ${added.length} new artworks. Total catalog size: ${combined.length}`);
  console.log('By type:', byType);
  console.log('By region:', byRegion);
}

main().catch((err) => {
  console.error('Wave 2 harvester failed:', err);
  process.exit(1);
});
