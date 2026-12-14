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
 * Museum/archive domains known to return HTTP 403 to automated/headless clients
 * due to WAF/bot protection despite working normally in browsers.
 * Entries should be periodically re-verified in a real browser.
 */
const WAF_ALLOWLIST = new Map([
  [
    'https://americanhistory.si.edu/collections',
    {
      reason: 'Smithsonian WAF returns 403 to non-browser clients',
      lastManuallyVerified: '2026-12-14',
    },
  ],
]);

const REQUEST_TIMEOUT_MS = 15000;
const MAX_VERIFY_AGE_DAYS = 180;

const args = process.argv.slice(2);
const offlineOnly = args.includes('--offline');
const markdownIdx = args.indexOf('--markdown');
const markdownReportPath = markdownIdx !== -1 ? args[markdownIdx + 1] : null;

const errors = [];
const warnings = [];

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
  }

  console.log(
    `Offline check: validated ${saints.length} saints, ${artworks.length} artworks, and ${artworksByUrl.size} unique source URLs.`
  );

  // 2. Live external URL checks
  if (!offlineOnly) {
    console.log(`\nChecking ${artworksByUrl.size} external URLs...`);

    const lastRequestByHost = new Map();
    for (const [url, ids] of artworksByUrl.entries()) {
      const host = new URL(url).host;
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
        errors.push(`ERR (${code}) ${url} [artworks: ${idList}]`);
        console.log(`  FAIL  ERR (${code})  ${url}`);
        continue;
      }

      if (res.status === 403 && WAF_ALLOWLIST.has(url)) {
        const meta = WAF_ALLOWLIST.get(url);
        const ageDays = Math.floor(
          (Date.now() - Date.parse(meta.lastManuallyVerified)) / (1000 * 60 * 60 * 24)
        );
        if (Number.isFinite(ageDays) && ageDays > MAX_VERIFY_AGE_DAYS) {
          warnings.push(
            `ALLOWLIST STALE (${ageDays}d old) ${url} — re-verify in browser [artworks: ${idList}]`
          );
        }
        console.log(`  ALLOW 403 (WAF)     ${url} (verified ${meta.lastManuallyVerified})`);
        continue;
      }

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
      lines.push('### Warnings (Redirects / Stale Allowlist)', '');
      for (const w of warnings) lines.push(`- \`${w}\``);
      lines.push('');
    }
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
