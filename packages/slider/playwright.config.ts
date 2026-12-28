import { defineConfig } from '@playwright/test';

// Runs against the built demo served by `vite preview`, in Chromium (the system browser, as in site/) and Firefox (Gecko, what Tom reads in).
const base = 'http://127.0.0.1:4331';
export default defineConfig({
  testDir: 'tests',
  timeout: 30_000,
  reporter: [['list']],
  // wheel gestures are timed; too many browsers at once stretch the gaps between synthetic events
  workers: 3,
  use: { baseURL: base, viewport: { width: 1280, height: 800 } },
  projects: [
    { name: 'chromium', use: { browserName: 'chromium', launchOptions: { executablePath: process.env.CHROMIUM ?? '/usr/bin/chromium' } } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
  webServer: { command: 'npx vite build && npx vite preview --host 127.0.0.1 --port 4331 --strictPort', url: base, reuseExistingServer: false, timeout: 60_000 },
});
