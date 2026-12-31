import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  testMatch: process.env.RESOLBA_HTTP_TEST === '1' ? '**/http.spec.ts' : '**/*.spec.ts',
  testIgnore: process.env.RESOLBA_HTTP_TEST === '1' ? [] : ['**/http.spec.ts'],
  timeout: 45_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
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
