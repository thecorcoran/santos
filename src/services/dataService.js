/**
 * dataService.js
 *
 * Strict data-access layer isolating all persistence and querying logic from UI components.
 * Currently backed by normalized local JSON files (saints.json & artworks.json).
 *
 * Scalability & Migration Notes:
 * - Every exported method is `async` and returns pagination-ready envelopes ({ items, total, hasMore }).
 * - To migrate to Supabase / PostgreSQL or a REST API, replace the internals of these functions
 *   with `supabase.from('saints')` / `supabase.from('artworks')` queries using `.range(from, to)`
 *   and Postgres `unaccent()` + `ilike` full-text search—no UI components need to change.
 */

import saintsData from '../data/saints.json';
import artworksData from '../data/artworks.json';

export const REGIONS = ['New Mexico', 'Mexico', 'Other Latino'];
export const ARTWORK_TYPES = [
  { id: 'retablo', label: 'Retablos' },
  { id: 'santo', label: 'Bultos' },
  { id: 'peruvian-retablo', label: 'Peruvian Retablos' },
];

/**
 * Strips diacritics/accents and lowercases text for accent- & case-insensitive matching.
 * Example: "San José" -> "san jose", "San Francisco de Asís" -> "san francisco de asis"
 *
 * @param {string} value
 * @returns {string}
 */
export function normalizeText(value) {
  if (value == null) return '';
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

// --- Precomputed in-memory indexes (simulating database indexes for O(1) joins) ---

const saintMap = new Map(saintsData.map((saint) => [saint.id, saint]));

const artworkCountBySaint = artworksData.reduce((acc, art) => {
  acc.set(art.saintId, (acc.get(art.saintId) || 0) + 1);
  return acc;
}, new Map());

const searchableSaints = saintsData.map((saint) => ({
  ...saint,
  artworkCount: artworkCountBySaint.get(saint.id) || 0,
  _normalizedNames: [
    normalizeText(saint.primaryName),
    ...(saint.alternateNames || []).map(normalizeText),
  ],
  _normalizedAttributes: (saint.attributes || []).map(normalizeText),
}));

/**
 * Resolves local public asset paths against Vite's BASE_URL (e.g., `/santos/` on GitHub Pages)
 * while leaving external http(s) and data URLs untouched.
 */
function resolveAssetUrl(url) {
  if (!url) return url;
  if (/^(https?:)?\/\//i.test(url) || url.startsWith('data:')) {
    return url;
  }
  const base = (import.meta.env?.BASE_URL || '/').replace(/\/$/, '');
  const cleanPath = url.replace(/^\/+/, '');
  return `${base}/${cleanPath}`;
}

/**
 * Hydrates an artwork row with its parent saint metadata (analogous to a SQL LEFT JOIN)
 * and resolves local image paths against the configured base URL.
 */
function hydrateArtwork(artwork) {
  return {
    ...artwork,
    thumbnailUrl: resolveAssetUrl(artwork.thumbnailUrl),
    fullImageUrl: resolveAssetUrl(artwork.fullImageUrl),
    saint: saintMap.get(artwork.saintId) || null,
  };
}

/**
 * Returns all saints (optionally filtered by accent- & case-insensitive search
 * matching `primaryName` and `alternateNames`), enriched with linked `artworkCount`.
 *
 * @param {{ query?: string }} [options]
 * @returns {Promise<Array>}
 */
export async function getSaints({ query = '' } = {}) {
  const normalizedQuery = normalizeText(query);

  const filtered = normalizedQuery
    ? searchableSaints.filter((saint) =>
        saint._normalizedNames.some((name) => name.includes(normalizedQuery))
      )
    : searchableSaints;

  return filtered
    .map(({ _normalizedNames, _normalizedAttributes, ...publicSaint }) => publicSaint)
    .sort((a, b) => {
      if (b.artworkCount !== a.artworkCount) {
        return b.artworkCount - a.artworkCount;
      }
      return a.primaryName.localeCompare(b.primaryName);
    });
}

/**
 * Returns all saints that share a given iconographic attribute (accent- & case-insensitive),
 * sorted by linked artwork count.
 *
 * @param {string} attribute
 * @returns {Promise<Array>}
 */
export async function getSaintsByAttribute(attribute) {
  const normalizedAttr = normalizeText(attribute);
  if (!normalizedAttr) return [];

  return searchableSaints
    .filter((saint) =>
      saint._normalizedAttributes.some(
        (attr) => attr === normalizedAttr || attr.includes(normalizedAttr) || normalizedAttr.includes(attr)
      )
    )
    .map(({ _normalizedNames, _normalizedAttributes, ...publicSaint }) => publicSaint)
    .sort((a, b) => {
      if (b.artworkCount !== a.artworkCount) {
        return b.artworkCount - a.artworkCount;
      }
      return a.primaryName.localeCompare(b.primaryName);
    });
}

/**
 * Fetches a single saint by slug ID along with artwork count and type/region breakdown.
 *
 * @param {string} saintId
 * @returns {Promise<Object|null>}
 */
export async function getSaintById(saintId) {
  if (!saintId) return null;
  const saint = saintMap.get(saintId);
  if (!saint) return null;

  const linkedArtworks = artworksData.filter((art) => art.saintId === saintId);
  const retabloCount = linkedArtworks.filter((art) => art.type === 'retablo').length;
  const santoCount = linkedArtworks.filter((art) => art.type === 'santo').length;
  const peruvianRetabloCount = linkedArtworks.filter((art) => art.type === 'peruvian-retablo').length;

  return {
    ...saint,
    artworkCount: linkedArtworks.length,
    retabloCount,
    santoCount,
    peruvianRetabloCount,
  };
}

/**
 * Queries artworks with server-style filtering and pagination.
 * Supports combining saint collection view, top-level type tab, region sub-filter,
 * and free-text saint search.
 *
 * @param {Object} params
 * @param {string|null} [params.saintId=null] - Filter to a single saint's collection
 * @param {'all'|'retablo'|'santo'} [params.type='all'] - Artwork type filter
 * @param {'all'|'New Mexico'|'Mexico'|'Other Latino'} [params.region='all'] - Regional tradition filter
 * @param {string} [params.searchQuery=''] - Accent- & case-insensitive query against linked saint names
 * @param {number} [params.page=1] - 1-based page number
 * @param {number} [params.pageSize=24] - Number of items per page (default 24)
 * @returns {Promise<{ items: Array, total: number, page: number, pageSize: number, hasMore: boolean }>}
 */
export async function getArtworks({
  saintId = null,
  type = 'all',
  region = 'all',
  searchQuery = '',
  attribute = null,
  page = 1,
  pageSize = 24,
} = {}) {
  const normalizedQuery = normalizeText(searchQuery);
  const normalizedAttr = normalizeText(attribute);

  // If an iconography attribute tag is active, find all saints carrying that attribute
  let attributeSaintIds = null;
  if (normalizedAttr) {
    attributeSaintIds = new Set(
      searchableSaints
        .filter((saint) =>
          saint._normalizedAttributes.some(
            (attr) =>
              attr === normalizedAttr ||
              attr.includes(normalizedAttr) ||
              normalizedAttr.includes(attr)
          )
        )
        .map((saint) => saint.id)
    );
  }

  // If a search query is active without an explicit saintId, find matching saint IDs first
  let matchingSaintIds = null;
  if (normalizedQuery && !saintId) {
    matchingSaintIds = new Set(
      searchableSaints
        .filter((saint) =>
          saint._normalizedNames.some((name) => name.includes(normalizedQuery))
        )
        .map((saint) => saint.id)
    );
  }

  const filtered = artworksData.filter((art) => {
    if (saintId && art.saintId !== saintId) return false;
    if (attributeSaintIds && !attributeSaintIds.has(art.saintId)) return false;
    if (type !== 'all' && art.type !== type) return false;
    if (region !== 'all' && art.region !== region) return false;

    if (matchingSaintIds) {
      const matchesSaint = matchingSaintIds.has(art.saintId);
      const matchesMeta =
        normalizeText(art.medium).includes(normalizedQuery) ||
        normalizeText(art.artist).includes(normalizedQuery) ||
        normalizeText(art.region).includes(normalizedQuery);
      if (!matchesSaint && !matchesMeta) return false;
    }

    return true;
  });

  const safePageSize = Math.max(1, Number(pageSize) || 24);
  const safePage = Math.max(1, Number(page) || 1);
  const startIndex = (safePage - 1) * safePageSize;
  const endIndex = startIndex + safePageSize;

  const pageItems = filtered.slice(startIndex, endIndex).map(hydrateArtwork);

  return {
    items: pageItems,
    total: filtered.length,
    page: safePage,
    pageSize: safePageSize,
    hasMore: endIndex < filtered.length,
  };
}

/**
 * Computes live cross-filtered facet counts for Type and Region filter buttons
 * given the current saint, attribute, search query, and complementary filter.
 */
export async function getFilterFacets({
  saintId = null,
  type = 'all',
  region = 'all',
  searchQuery = '',
  attribute = null,
} = {}) {
  const normalizedQuery = normalizeText(searchQuery);
  const normalizedAttr = normalizeText(attribute);

  let attributeSaintIds = null;
  if (normalizedAttr) {
    attributeSaintIds = new Set(
      searchableSaints
        .filter((saint) =>
          saint._normalizedAttributes.some(
            (attr) =>
              attr === normalizedAttr ||
              attr.includes(normalizedAttr) ||
              normalizedAttr.includes(attr)
          )
        )
        .map((saint) => saint.id)
    );
  }

  let matchingSaintIds = null;
  if (normalizedQuery && !saintId) {
    matchingSaintIds = new Set(
      searchableSaints
        .filter((saint) =>
          saint._normalizedNames.some((name) => name.includes(normalizedQuery))
        )
        .map((saint) => saint.id)
    );
  }

  const baseMatches = artworksData.filter((art) => {
    if (saintId && art.saintId !== saintId) return false;
    if (attributeSaintIds && !attributeSaintIds.has(art.saintId)) return false;
    if (matchingSaintIds) {
      const matchesSaint = matchingSaintIds.has(art.saintId);
      const matchesMeta =
        normalizeText(art.medium).includes(normalizedQuery) ||
        normalizeText(art.artist).includes(normalizedQuery) ||
        normalizeText(art.region).includes(normalizedQuery);
      if (!matchesSaint && !matchesMeta) return false;
    }
    return true;
  });

  // Type counts respect the active region (so switching type shows exact hits for current region)
  const typeCounts = { all: 0, retablo: 0, santo: 0, 'peruvian-retablo': 0 };
  for (const art of baseMatches) {
    if (region !== 'all' && art.region !== region) continue;
    typeCounts.all += 1;
    if (typeCounts[art.type] !== undefined) {
      typeCounts[art.type] += 1;
    }
  }

  // Region counts respect the active type (so switching region shows exact hits for current type)
  const regionCounts = { all: 0 };
  for (const r of REGIONS) regionCounts[r] = 0;
  for (const art of baseMatches) {
    if (type !== 'all' && art.type !== type) continue;
    regionCounts.all += 1;
    if (regionCounts[art.region] !== undefined) {
      regionCounts[art.region] += 1;
    }
  }

  return { typeCounts, regionCounts };
}

/**
 * Fetches a single artwork record hydrated with its linked saint.
 *
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
export async function getArtworkById(id) {
  const found = artworksData.find((art) => art.id === id);
  return found ? hydrateArtwork(found) : null;
}

/**
 * Returns aggregate catalog counts for navigation badges and directory headers.
 *
 * @returns {Promise<{ totalArtworks: number, totalSaints: number, retabloCount: number, santoCount: number }>}
 */
export async function getCollectionStats() {
  return {
    totalArtworks: artworksData.length,
    totalSaints: saintsData.length,
    retabloCount: artworksData.filter((art) => art.type === 'retablo').length,
    santoCount: artworksData.filter((art) => art.type === 'santo').length,
    peruvianRetabloCount: artworksData.filter((art) => art.type === 'peruvian-retablo').length,
  };
}
