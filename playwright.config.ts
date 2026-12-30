import { defineConfig, devices } from '@playwright/test';

const live = process.env.LIVE_URL;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : 3,
  timeout: 60_000,
  reporter: process.env.CI ? [['github'], ['blob']] : 'list',
  use: { baseURL: live ?? 'http://localhost:4790/ashleymc/', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'safari', use: { ...devices['Desktop Safari'] } },
    { name: 'phone', use: { ...devices['iPhone 13'] } },
  ],
  webServer: live ? undefined : { command: 'npx astro preview --port 4790 --ignore-lock', url: 'http://localhost:4790/ashleymc/', env: { SITE_BASE: '/ashleymc' }, reuseExistingServer: !process.env.CI },
});
