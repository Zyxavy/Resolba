/**
 * N09 production bundle budget verification script (docs/technical/requirements.md#proposed-quality-and-performance-targets).
 *
 * Measures ONLY empty-cache initial-route assets referenced by dist/index.html
 * (HTML, CSS, entry/preloaded JS, and fonts) while reporting lazy-loaded route chunks separately:
 * - Initial route total compressed bytes: <= 200 KB (204,800 bytes)
 * - Initial route JavaScript compressed subset: <= 100 KB (102,400 bytes)
 * - Zero map libraries loaded on the initial route.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DIST_DIR = path.resolve(import.meta.dirname, '..', 'dist');
const INDEX_HTML = path.join(DIST_DIR, 'index.html');
const MAX_TOTAL_GZIP_BYTES = 200 * 1024;
const MAX_JS_GZIP_BYTES = 100 * 1024;

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

if (!fs.existsSync(INDEX_HTML)) {
  console.error('ERROR: dist/index.html not found. Run `npm run build` first.');
  process.exit(1);
}

const htmlText = fs.readFileSync(INDEX_HTML, 'utf8');
const initialRelSet = new Set(['index.html']);

// Extract entry scripts, stylesheets, and modulepreloads from built index.html
const assetRefRe = /(?:src|href)=["']\/?(assets\/[^"']+)["']/g;
for (const match of htmlText.matchAll(assetRefRe)) {
  initialRelSet.add(match[1]);
}

const allFiles = walk(DIST_DIR);
const initialRows = [];
const lazyRows = [];
let totalRaw = 0;
let totalGzip = 0;
let jsRaw = 0;
let jsGzip = 0;

for (const file of allFiles) {
  const rel = path.relative(DIST_DIR, file).replace(/\\/g, '/');
  const ext = path.extname(rel).toLowerCase();
  if (!['.html', '.js', '.css', '.woff', '.woff2', '.ttf', '.otf'].includes(ext)) continue;
  if (rel === 'sw.js') continue;

  const buf = fs.readFileSync(file);
  const gz = zlib.gzipSync(buf, { level: 9 });
  const row = {
    file: rel,
    rawKB: (buf.length / 1024).toFixed(2),
    gzipKB: (gz.length / 1024).toFixed(2),
  };

  if (initialRelSet.has(rel)) {
    if (/leaflet|maplibre|mapbox/i.test(rel)) {
      console.error(`FAIL (N09): Map bundle loaded on initial route: ${rel}`);
      process.exit(1);
    }
    totalRaw += buf.length;
    totalGzip += gz.length;
    if (ext === '.js') {
      jsRaw += buf.length;
      jsGzip += gz.length;
    }
    initialRows.push(row);
  } else {
    lazyRows.push(row);
  }
}

console.log('Resolba N09 Initial-Route Production Bundle Report:');
for (const r of initialRows) {
  console.log(`  - [initial] ${r.file}: ${r.rawKB} KB raw | ${r.gzipKB} KB gzip`);
}
for (const r of lazyRows) {
  console.log(`  - [lazy]    ${r.file}: ${r.rawKB} KB raw | ${r.gzipKB} KB gzip`);
}
console.log(
  `JS subtotal (initial):    ${(jsRaw / 1024).toFixed(2)} KB raw | ${(jsGzip / 1024).toFixed(2)} KB gzip (budget <= 100.00 KB)`,
);
console.log(
  `Total initial route:      ${(totalRaw / 1024).toFixed(2)} KB raw | ${(totalGzip / 1024).toFixed(2)} KB gzip (budget <= 200.00 KB)`,
);

if (jsGzip > MAX_JS_GZIP_BYTES) {
  console.error(`FAIL (N09): Initial JS gzipped size (${jsGzip} B) exceeds 100 KB limit.`);
  process.exit(1);
}
if (totalGzip > MAX_TOTAL_GZIP_BYTES) {
  console.error(`FAIL (N09): Initial total gzipped size (${totalGzip} B) exceeds 200 KB limit.`);
  process.exit(1);
}

console.log('PASS (N09): Initial route meets both compressed byte budgets with zero map bundles.');
