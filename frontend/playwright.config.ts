import { defineConfig, devices } from '@playwright/test';

const intake = process.env.RESOLBA_INTAKE_TEST === '1';
const http = process.env.RESOLBA_HTTP_TEST === '1';

export default defineConfig({
  testDir: './e2e',
  testMatch: intake ? '**/intake.spec.ts' : http ? '**/http.spec.ts' : '**/*.spec.ts',
  testIgnore: intake || http ? [] : ['**/http.spec.ts', '**/intake.spec.ts'],
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: intake ? 'off' : 'retain-on-failure',
    serviceWorkers: 'allow',
  },
  projects: [
    {
      name: 'mobile-360px',
      use: {
        ...devices['Pixel 5'],
        viewport: { width: 360, height: 800 },
        hasTouch: true,
      },
    },
  ],
  ...(process.env.RESOLBA_E2E_EXTERNAL_SERVER
    ? {}
    : {
        webServer: {
          command:
            'node ./node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173 --strictPort',
          url: 'http://127.0.0.1:4173',
          reuseExistingServer: !process.env.CI,
          timeout: 30_000,
        },
      }),
});
