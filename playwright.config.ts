import { defineConfig, devices } from '@playwright/test';

const crossBrowserProjects =
  process.env.PLAYWRIGHT_BROWSERS === 'all'
    ? [
        {
          name: 'firefox',
          use: { ...devices['Desktop Firefox'] },
        },
        {
          name: 'webkit',
          use: { ...devices['Desktop Safari'] },
        },
      ]
    : [];
const crossBrowserWorkers =
  process.env.PLAYWRIGHT_BROWSERS === 'all' ? 1 : undefined;
const baseURL = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : crossBrowserWorkers,
  reporter: 'list',
  use: {
    baseURL,
    locale: 'de-DE',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(process.env.PLAYWRIGHT_CHANNEL
          ? { channel: process.env.PLAYWRIGHT_CHANNEL }
          : {}),
      },
    },
    ...crossBrowserProjects,
  ],
  webServer: process.env.E2E_BASE_URL ? undefined : {
    command: 'npm run build && npm run preview -- --host 127.0.0.1',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
    timeout: 120 * 1000,
  },
});
