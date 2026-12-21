// playwright.config.ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  retries: process.env['CI'] ? 2 : 0,
  reporter: [['html'], ['list']],

  use: {
    baseURL: process.env['E2E_BASE_URL'] || 'http://localhost:4200',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    // ─── Browser role projects ───────────────────────────────
    {
      name: 'tenant',
      testDir: './e2e/tenant',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'owner',
      testDir: './e2e/owner',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'admin',
      testDir: './e2e/admin',
      use: { ...devices['Desktop Chrome'] },
    },

    // ─── API-only project (no browser) ───────────────────────
    {
      name: 'api',
      testDir: './e2e/api',
      use: {}, // no browser needed
    },
  ],
});