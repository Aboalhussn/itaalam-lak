import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: 0,
  use: {
    baseURL: 'http://localhost:4173/itaalam-lak/',
    ...devices['Pixel 7'],
    locale: 'ar-IQ',
    timezoneId: 'Asia/Baghdad',
    ...(process.env.PW_CHROMIUM_PATH ? { launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH } } : {}),
  },
  webServer: {
    command: 'pnpm exec vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/itaalam-lak/',
    reuseExistingServer: true,
  },
});
