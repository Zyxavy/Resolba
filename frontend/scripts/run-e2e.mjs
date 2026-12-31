/**
 * Runs Playwright E2E tests against an in-process Vite preview server (`dist/`)
 * so the server closes cleanly on Windows and Linux without orphaned child processes.
 */

import { spawn } from 'node:child_process';
import path from 'node:path';
import { preview } from 'vite';

const FRONTEND_DIR = path.resolve(import.meta.dirname, '..');
const PORT = 4173;

const server = await preview({
  root: FRONTEND_DIR,
  preview: {
    host: '127.0.0.1',
    port: PORT,
    strictPort: true,
  },
});

const cliPath = path.join(FRONTEND_DIR, 'node_modules', '@playwright', 'test', 'cli.js');
const extraArgs = process.argv.slice(2);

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
