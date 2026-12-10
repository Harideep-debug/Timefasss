import { defineConfig } from '@playwright/test';

delete process.env.HTTP_PROXY;
delete process.env.HTTPS_PROXY;
delete process.env.http_proxy;
delete process.env.https_proxy;
process.env.NO_PROXY = '127.0.0.1,localhost';

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  use: {
    baseURL: 'http://127.0.0.1:3105',
    channel: 'chrome',
    headless: true
  },
  webServer: {
    command: 'node node_modules/next/dist/bin/next start -p 3105 -H 127.0.0.1',
    url: 'http://127.0.0.1:3105',
    reuseExistingServer: true,
    timeout: 30_000
  }
});
