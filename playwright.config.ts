import { defineConfig } from '@playwright/test';

process.env.NO_PROXY = '127.0.0.1,localhost';

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  use: {
    baseURL: 'http://127.0.0.1:3100',
    channel: 'chrome',
    headless: true
  },
  webServer: {
    command: 'npx.cmd next start -p 3100 -H 127.0.0.1',
    url: 'http://127.0.0.1:3100',
    reuseExistingServer: false,
    timeout: 30_000
  }
});
