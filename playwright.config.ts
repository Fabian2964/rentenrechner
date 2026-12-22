import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  reporter: 'list',
  use: {
    testIdAttribute: 'data-test',
    baseURL: 'http://localhost:4173',
    locale: 'de-DE',
    timezoneId: 'Europe/Berlin',
    // Optional: vorhandenen Browser statt des mitgelieferten nutzen.
    launchOptions: process.env.CHROMIUM_PFAD ? { executablePath: process.env.CHROMIUM_PFAD } : {},
  },
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'handy', use: { ...devices['Pixel 7'] } },
    // Safari läuft in GitHub mit, weil der Browser nicht überall installiert ist.
    ...(process.env.CI ? [{ name: 'iphone', use: { ...devices['iPhone 15'] } }] : []),
  ],
});
