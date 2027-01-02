/**
 * Runs Playwright E2E tests against an in-process Vite preview server (`dist/`)
 * so the server closes cleanly on Windows and Linux without orphaned child processes.
 */

import { spawn } from 'node:child_process';
import path from 'node:path';
import { build, loadEnv, preview } from 'vite';

const FRONTEND_DIR = path.resolve(import.meta.dirname, '..');
const PORT = 4173;

if (loadEnv('production', FRONTEND_DIR).VITE_API_BASE_URL) {
  throw new Error('Browser fixtures require an unset VITE_API_BASE_URL');
}

const intake = process.argv[2] === '--intake';
if (intake) {
  process.env.RESOLBA_INTAKE_TEST = '1';
  process.env.RESOLBA_HTTP_TEST = '1';
  const health = await fetch('http://127.0.0.1:18175/healthz', { redirect: 'error' });
  if (!health.ok || (await health.json()).status !== 'ready')
    throw new Error('Local API unavailable');
}
const httpTest = process.env.RESOLBA_HTTP_TEST === '1';
const outDir = httpTest ? 'dist/http-test' : 'dist';
if (httpTest) {
  process.env.VITE_API_BASE_URL = '/api/v1';
  await build({ build: { outDir } });
  await import('./build-worker.mjs');
}
const server = await preview({
  build: { outDir },
  root: FRONTEND_DIR,
  preview: {
    proxy: intake ? { '^/api/v1/reports(?:/|$)': 'http://127.0.0.1:18175' } : {},
    host: '127.0.0.1',
    port: PORT,
    strictPort: true,
  },
});

const cliPath = path.join(FRONTEND_DIR, 'node_modules', '@playwright', 'test', 'cli.js');
const extraArgs = process.argv.slice(intake ? 3 : 2);

if (intake && extraArgs[0] === '--serve') {
  server.printUrls();
  await new Promise((resolve) => server.httpServer.once('close', resolve));
  process.exit(0);
}

const exitCode = await new Promise((resolve) => {
  const child = spawn(process.execPath, [cliPath, 'test', ...extraArgs], {
    cwd: FRONTEND_DIR,
    stdio: 'inherit',
    env: {
      ...process.env,
      RESOLBA_E2E_EXTERNAL_SERVER: '1',
    },
  });
  child.on('exit', (code) => resolve(code ?? 1));
  child.on('error', () => resolve(1));
});

await new Promise((resolve) => server.httpServer.close(() => resolve(undefined)));
process.exit(Number(exitCode));
