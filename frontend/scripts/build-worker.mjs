import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const directory = new URL(
  process.env.RESOLBA_HTTP_TEST === '1' ? '../dist/http-test/' : '../dist/',
  import.meta.url,
);
const read = (path) => readFile(new URL(path, directory));
const html = (await read('index.html')).toString();
const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]);
if (!assets.some((asset) => asset.endsWith('.js')))
  throw new Error('No entry script in index.html');
const shell = ['/index.html', '/manifest.webmanifest', '/icon.svg', ...assets];
const worker = await read('sw.js');
const version = createHash('sha256').update(worker);
for (const path of shell) version.update(await read(path.slice(1)));
const config = {
  cache: 'resolba-shell-' + version.digest('hex').slice(0, 20),
  paths: shell,
};
await writeFile(
  new URL('sw.js', directory),
  'const shell = ' + JSON.stringify(config) + ';\n' + worker,
);
