import { defineConfig, devices } from '@playwright/test';

const launch = process.env.PW_CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH } } : {};
const common = { ...devices['Pixel 7'], locale: 'ar-IQ', timezoneId: 'Asia/Baghdad', ...launch };

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: 0,
  projects: [
    // Default build: no Supabase keys → leaderboard/accounts show "not connected".
    { name: 'offline-first', testMatch: /smoke\.spec\.ts/, use: { ...common, baseURL: 'http://localhost:4173/itaalam-lak/' } },
    // Build with fake keys; the Supabase API is mocked with page.route.
    { name: 'supabase-mock', testMatch: /accounts\.spec\.ts/, use: { ...common, baseURL: 'http://localhost:4174/itaalam-lak/' } },
  ],
  webServer: [
    { command: 'pnpm exec vite preview --port 4173 --strictPort', url: 'http://localhost:4173/itaalam-lak/', reuseExistingServer: true },
    { command: 'pnpm exec vite preview --port 4174 --strictPort --outDir dist-mock --bypass-lock', url: 'http://localhost:4174/itaalam-lak/', reuseExistingServer: true },
  ],
});
