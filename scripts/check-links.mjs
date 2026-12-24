#!/usr/bin/env node
/**
 * Automated data, local asset, and external link integrity checker.
 *
 * Usage:
 *   node scripts/check-links.mjs               # Full check (offline data/assets + live external URLs)
 *   node scripts/check-links.mjs --offline     # Fast deterministic check (no network)
 *   node scripts/check-links.mjs --markdown report.md  # Write Markdown summary on failures
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const SAINTS_PATH = path.join(ROOT, 'src', 'data', 'saints.json');
const ARTWORKS_PATH = path.join(ROOT, 'src', 'data', 'artworks.json');
const PUBLIC_DIR = path.join(ROOT, 'public');

/**
 * Many museums turn automated visitors away (401, 403, 429) or are briefly down (5xx) while the page works in a
 * browser. That says nothing about the link, so it is reported as "could not check" and does not fail the run.
 * A missing page (404, 410) or a dead address does fail it.
 */
const TURNED_AWAY = (status) => [401, 403, 429].includes(status) || status >= 500;
/** After this many refusals in a row, stop asking that museum. */
const GIVE_UP_AFTER = 4;

const REQUEST_TIMEOUT_MS = 15000;

const args = process.argv.slice(2);
const offlineOnly = args.includes('--offline');
const markdownIdx = args.indexOf('--markdown');
const markdownReportPath = markdownIdx !== -1 ? args[markdownIdx + 1] : null;

const errors = [];
const warnings = [];
const unchecked = new Map(); // host -> { reasons, count }
function couldNotCheck(url, reason, n = 1) {
  const host = new URL(url).host, u = unchecked.get(host) || { reasons: new Set(), count: 0 };
  u.reasons.add(reason); u.count += n; unchecked.set(host, u);
}

function loadJson(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw);
}

function checkLocalAsset(artworkId, field, assetUrl) {
  if (!assetUrl || typeof assetUrl !== 'string') {
    errors.push(`[${artworkId}] Missing ${field}`);
    return;
  }
  if (/^(https?:)?\/\//i.test(assetUrl) || assetUrl.startsWith('data:')) {
    return;
  }
  const relativePath = assetUrl.replace(/^\/+/, '');
  const fullPath = path.join(PUBLIC_DIR, relativePath);
  if (!fs.existsSync(fullPath)) {
    errors.push(`[${artworkId}] Missing local asset for ${field}: ${assetUrl} (expected at public/${relativePath})`);
  }
}

function normalizeUrlForComparison(rawUrl) {
  try {
    const u = new URL(rawUrl);
    return `${u.origin}${u.pathname.replace(/\/+$/, '')}${u.search}`;
  } catch {
    return rawUrl;
  }
}

async function fetchWithRetry(url, retries = 2) {
  let lastError = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'GET',
        redirect: 'follow',
        headers: {
          'User-Agent':
            'SantosDirectoryLinkChecker/1.0 (https://github.com/thecorcoran/santos)',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
      // Drain body to release sockets cleanly
      await res.arrayBuffer().catch(() => {});
      if ((res.status === 429 || res.status >= 500) && attempt < retries) {
        const retryAfterSec = Number(res.headers.get('retry-after'));
        const delayMs = Number.isFinite(retryAfterSec) && retryAfterSec > 0
          ? Math.min(retryAfterSec * 1000, 10000)
          : 1500 * (attempt + 1);
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      return { res, error: null };
    } catch (err) {
      lastError = err;
    }
  }
  return { res: null, error: lastError };
}

async function main() {
  const saints = loadJson(SAINTS_PATH);
  const artworks = loadJson(ARTWORKS_PATH);

  const saintIds = new Set(saints.map((s) => s.id));
  const artworksByUrl = new Map();

  // 1. Offline checks: relational integrity, local assets, URL syntax
  for (const art of artworks) {
    if (!saintIds.has(art.saintId)) {
      errors.push(`[${art.id}] Unknown saintId "${art.saintId}" (not found in saints.json)`);
    }

    checkLocalAsset(art.id, 'thumbnailUrl', art.thumbnailUrl);
    checkLocalAsset(art.id, 'fullImageUrl', art.fullImageUrl);

    if (!art.citation || typeof art.citation !== 'string' || !art.citation.trim()) {
      errors.push(`[${art.id}] Missing archival citation`);
    }
    if (!art.license || typeof art.license !== 'string' || !art.license.trim()) {
      errors.push(`[${art.id}] Missing license`);
    }

    if (!art.sourceUrl || typeof art.sourceUrl !== 'string') {
      errors.push(`[${art.id}] Missing sourceUrl`);
      continue;
    }

    let parsed;
    try {
      parsed = new URL(art.sourceUrl);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        errors.push(`[${art.id}] Invalid protocol in sourceUrl: ${art.sourceUrl}`);
        continue;
      }
    } catch {
      errors.push(`[${art.id}] Malformed sourceUrl: ${art.sourceUrl}`);
      continue;
    }

    if (!artworksByUrl.has(art.sourceUrl)) {
      artworksByUrl.set(art.sourceUrl, []);
    }
    artworksByUrl.get(art.sourceUrl).push(art.id);
    if (artworksByUrl.get(art.sourceUrl).length > 1) errors.push(`[${art.id}] Same source as ${artworksByUrl.get(art.sourceUrl)[0]}`);
  }

  console.log(
    `Offline check: validated ${saints.length} saints, ${artworks.length} artworks, and ${artworksByUrl.size} unique source URLs.`
  );

  // 2. Live external URL checks
  if (!offlineOnly) {
    console.log(`\nChecking ${artworksByUrl.size} external URLs...`);

    const commonsUrls = [];
    const otherUrls = [];

    for (const [url, ids] of artworksByUrl.entries()) {
      const m = url.match(/^https:\/\/commons\.wikimedia\.org\/wiki\/(File:.+)$/);
      if (m) {
        commonsUrls.push({ url, ids, title: decodeURIComponent(m[1]).replace(/_/g, ' ') });
      } else {
        otherUrls.push({ url, ids });
      }
    }

    // Batch-verify Wikimedia Commons File: pages 40 at a time via MediaWiki POST API
    if (commonsUrls.length > 0) {
      let okCount = 0;
      for (let i = 0; i < commonsUrls.length; i += 40) {
        const batch = commonsUrls.slice(i, i + 40);
        const body = new URLSearchParams({
          action: 'query',
          titles: batch.map((b) => b.title).join('|'),
          format: 'json',
        });

        let data;
        try {
          const jsonRes = await fetch('https://commons.wikimedia.org/w/api.php', {
            method: 'POST',
            headers: {
              'User-Agent': 'SantosDirectoryLinkChecker/1.0 (https://github.com/thecorcoran/santos)',
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body,
            signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
          });
          if (!jsonRes.ok) {
            couldNotCheck(batch[0].url, `HTTP ${jsonRes.status}`, batch.length);
            continue;
          }
          data = await jsonRes.json();
        } catch (err) {
          const reason = err.cause?.code || err.message;
          couldNotCheck(batch[0].url, reason, batch.length);
          continue;
        }

        if (!data.query) {
          couldNotCheck(batch[0].url, data.error?.code || 'no answer', batch.length);
          continue;
        }

        const normalizedMap = new Map();
        for (const n of data.query?.normalized || []) {
          normalizedMap.set(n.from, n.to);
        }
        const existingTitles = new Set();
        for (const page of Object.values(data.query?.pages || {})) {
          if (page && page.missing === undefined && page.pageid > 0) {
            existingTitles.add(page.title);
          }
        }

        for (const item of batch) {
          const canonical = normalizedMap.get(item.title) || item.title;
          if (existingTitles.has(canonical)) {
            okCount++;
          } else {
            errors.push(`HTTP 404 ${item.url} [artworks: ${item.ids.join(', ')}]`);
            console.log(`  FAIL  404 (missing)  ${item.url}`);
          }
        }
      }
      console.log(`  OK    Wikimedia Commons API batch check: ${okCount}/${commonsUrls.length} verified`);
    }

    // Direct HTTP GET check for all non-Wikimedia URLs
    const lastRequestByHost = new Map();
    const refusals = new Map();
    for (const { url, ids } of otherUrls) {
      const host = new URL(url).host;
      if ((refusals.get(host) || 0) >= GIVE_UP_AFTER) {
        couldNotCheck(url, 'skipped after repeated refusals');
        continue;
      }
      const lastTs = lastRequestByHost.get(host) || 0;
      const elapsed = Date.now() - lastTs;
      if (elapsed < 400) {
        await new Promise((r) => setTimeout(r, 400 - elapsed));
      }
      lastRequestByHost.set(host, Date.now());

      const idList = ids.join(', ');
      const { res, error } = await fetchWithRetry(url, 2);

      if (error) {
        const code = error.cause?.code || error.name || error.message;
        if (code !== 'ENOTFOUND') {
          refusals.set(host, (refusals.get(host) || 0) + 1);
          couldNotCheck(url, code);
          continue;
        }
        errors.push(`ERR (${code}) ${url} [artworks: ${idList}]`);
        console.log(`  FAIL  ERR (${code})  ${url}`);
        continue;
      }

      if (TURNED_AWAY(res.status)) {
        refusals.set(host, (refusals.get(host) || 0) + 1);
        couldNotCheck(url, `HTTP ${res.status}`);
        continue;
      }
      refusals.set(host, 0);

      if (res.status < 200 || res.status >= 400) {
        errors.push(`HTTP ${res.status} ${url} [artworks: ${idList}]`);
        console.log(`  FAIL  HTTP ${res.status}     ${url}`);
        continue;
      }

      if (
        res.redirected &&
        normalizeUrlForComparison(res.url) !== normalizeUrlForComparison(url)
      ) {
        warnings.push(`REDIRECT ${url} -> ${res.url} [artworks: ${idList}]`);
        console.log(`  WARN  ${res.status} REDIRECT ${url} -> ${res.url}`);
      } else {
        console.log(`  OK    ${res.status}          ${url}`);
      }
    }
  }

  // 3. Report summary
  console.log('\n--- Summary ---');
  console.log(`Errors:   ${errors.length}`);
  console.log(`Warnings: ${warnings.length}`);
  const skipped = [...unchecked].map(([host, u]) => `${host}: ${u.count} (${[...u.reasons].join(', ')})`);
  if (skipped.length > 0) {
    console.log('\nCould not check (the site turned the checker away; open one in a browser to be sure):');
    for (const l of skipped) console.log(`  - ${l}`);
  }

  if (warnings.length > 0) {
    console.log('\nWarnings:');
    for (const w of warnings) console.log(`  - ${w}`);
  }

  if (errors.length > 0) {
    console.error('\nErrors:');
    for (const e of errors) console.error(`  - ${e}`);
  }

  if (markdownReportPath && (errors.length > 0 || warnings.length > 0)) {
    const lines = [
      '## Link & Data Integrity Report',
      '',
      `- **Errors:** ${errors.length}`,
      `- **Warnings:** ${warnings.length}`,
      '',
    ];
    if (errors.length > 0) {
      lines.push('### Broken Links / Errors', '');
      for (const e of errors) lines.push(`- \`${e}\``);
      lines.push('');
    }
    if (warnings.length > 0) {
      lines.push('### Warnings (Redirects)', '');
      for (const w of warnings) lines.push(`- \`${w}\``);
      lines.push('');
    }
    if (skipped.length > 0) lines.push('### Could not check', '', ...skipped.map((l) => `- ${l}`), '');
    fs.writeFileSync(markdownReportPath, lines.join('\n'), 'utf8');
  }

  if (errors.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Unexpected error running link checker:', err);
  process.exit(1);
});
