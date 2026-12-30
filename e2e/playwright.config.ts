import { defineConfig } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';

// Authenticated scenarios against the isolated test environment. Never pointed at production:
// global-setup runs the same guard the seed scripts use and refuses to start otherwise.
const BASE = process.env.NEXT_PUBLIC_APP_URL ?? 'http://127.0.0.1:3100';

export default defineConfig({
  testDir: path.join(__dirname, 'tests'),
  globalSetup: path.join(__dirname, 'global-setup.ts'),
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  outputDir: path.join(__dirname, 'test-results'),
  use: { baseURL: BASE, screenshot: 'only-on-failure', trace: 'retain-on-failure', serviceWorkers: 'block' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
});

export const accountsFile = path.join(__dirname, '..', 'test-env', '.accounts.json');
export function accountsExist() { return fs.existsSync(accountsFile); }
