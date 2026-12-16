import { readFileSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

const version = JSON.parse(readFileSync('package.json', 'utf8')).version as string;
const port = process.env.CORAL_E2E_PORT ?? '4174';
const origin = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './e2e',
  testMatch: ['cross-browser-smoke0220.spec.ts'],
  fullyParallel: true,
  workers: 2,
  forbidOnly: !!process.env.CI,
  retries: 0,
  preserveOutput: 'never',
  reporter: [
    [process.env.CI ? 'github' : 'list'],
  ],
  use: {
    baseURL: origin,
    storageState: {
      cookies: [],
      origins: [{
        origin,
        localStorage: [{ name: `coral-welcome-seen:${version}`, value: 'true' }],
      }],
    },
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
  projects: [
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: `npm run preview -w @coral-viz/diagram-editor -- --host 127.0.0.1 --port ${port} --strictPort`,
    url: `${origin}/coral/`,
    reuseExistingServer: !process.env.CI && !process.env.CORAL_E2E_PORT,
    timeout: 120_000,
  },
});
