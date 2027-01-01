'use strict';
const {defineConfig, devices} = require('@playwright/test');

// CHROME_PATH lets you use a Chrome that is already installed instead of downloading browsers.
const chrome = process.env.CHROME_PATH ? {launchOptions: {executablePath: process.env.CHROME_PATH}} : {};

module.exports = defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  // The offline worker is tested on its own. In other tests it would only add background requests.
  use: {baseURL: 'http://127.0.0.1:4173', locale: 'en-GB', timezoneId: 'Asia/Almaty', serviceWorkers: 'block', trace: 'on-first-retry'},
  webServer: {command: 'node tools/serve.mjs . 4173', url: 'http://127.0.0.1:4173/', reuseExistingServer: !process.env.CI},
  projects: [
    {name: 'chromium', use: {...devices['Desktop Chrome'], ...chrome}},
    {name: 'firefox', use: {...devices['Desktop Firefox']}},
    {name: 'webkit', use: {...devices['Desktop Safari']}},
    {name: 'android', use: {...devices['Pixel 7'], ...chrome}},
    {name: 'iphone', use: {...devices['iPhone 14']}},
  ],
});
