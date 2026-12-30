/**
 * N09 production bundle budget verification script (docs/technical/requirements.md#proposed-quality-and-performance-targets).
 *
 * Budget targets (empty cache, initial route, gzipped):
 * - Total compressed bytes (HTML + CSS + JS + fonts): <= 200 KB (204,800 bytes)
 * - JavaScript compressed subset: <= 100 KB (102,400 bytes)
 * - Zero map libraries loaded on the initial route.
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const DIST_DIR = path.resolve(import.meta.dirname, '..', 'dist');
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

if (!fs.existsSync(DIST_DIR)) {
  console.error('ERROR: dist/ not found. Run `npm run build` first.');
  process.exit(1);
}

const files = walk(DIST_DIR);
const rows = [];
let totalRaw = 0;
let totalGzip = 0;
let jsRaw = 0;
let jsGzip = 0;

for (const file of files) {
  const rel = path.relative(DIST_DIR, file).replace(/\\/g, '/');
  // Exclude service worker, manifest, and icon from initial HTML/CSS/JS/font route bytes if separate,
  // or measure initial-route HTML + CSS + JS + fonts strictly per N09.
  const ext = path.extname(rel).toLowerCase();
  if (!['.html', '.js', '.css', '.woff', '.woff2', '.ttf', '.otf'].includes(ext)) continue;
  if (rel === 'sw.js') continue;

  const buf = fs.readFileSync(file);
  const gz = zlib.gzipSync(buf, { level: 9 });
  totalRaw += buf.length;
  totalGzip += gz.length;
  if (ext === '.js') {
    jsRaw += buf.length;
    jsGzip += gz.length;
  }

  if (/leaflet|maplibre|mapbox/i.test(rel)) {
    console.error(`FAIL (N09): Map bundle loaded on initial route: ${rel}`);
    process.exit(1);
  }

  rows.push({
    file: rel,
    rawKB: (buf.length / 1024).toFixed(2),
    gzipKB: (gz.length / 1024).toFixed(2),
  });
}

console.log('Resolba N09 Initial-Route Production Bundle Report:');
for (const r of rows) {
  console.log(`  - ${r.file}: ${r.rawKB} KB raw | ${r.gzipKB} KB gzip`);
}
console.log(
  `JS subtotal:    ${(jsRaw / 1024).toFixed(2)} KB raw | ${(jsGzip / 1024).toFixed(2)} KB gzip (budget <= 100.00 KB)`,
);
console.log(
  `Total initial:  ${(totalRaw / 1024).toFixed(2)} KB raw | ${(totalGzip / 1024).toFixed(2)} KB gzip (budget <= 200.00 KB)`,
);

if (jsGzip > MAX_JS_GZIP_BYTES) {
  console.error(`FAIL (N09): JS gzipped size (${jsGzip} B) exceeds 100 KB limit.`);
  process.exit(1);
}
if (totalGzip > MAX_TOTAL_GZIP_BYTES) {
  console.error(`FAIL (N09): Total gzipped size (${totalGzip} B) exceeds 200 KB limit.`);
  process.exit(1);
}

console.log('PASS (N09): Initial route meets both compressed byte budgets with zero map bundles.');
