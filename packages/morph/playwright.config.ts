import { defineConfig } from '@playwright/test';

// The demo, built and previewed, in Chromium and Firefox (as slider's suite).
const base = 'http://127.0.0.1:4341';
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  timeout: 30_000,
  use: { baseURL: base, viewport: { width: 1280, height: 800 } },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', launchOptions: { executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium' } } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
  webServer: { command: 'npx vite build && npx vite preview --host 127.0.0.1 --port 4341 --strictPort', url: base, reuseExistingServer: false, timeout: 60_000 },
});
