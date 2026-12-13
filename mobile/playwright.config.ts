import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:8098',
    trace: 'off',
    video: 'off',
    screenshot: 'off',
  },
  webServer: {
    command: 'npx expo start --web --port 8098',
    url: 'http://127.0.0.1:8098',
    reuseExistingServer: false,
    timeout: 120000,
  },
});