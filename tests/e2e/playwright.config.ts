import { defineConfig, devices } from '@playwright/test';
import { E2E_ENVIRONMENT, E2E_PORTS } from '@config/environment';
import { API_BASE_URL, WEB_BASE_URL } from '@constants/urls';

export default defineConfig({
  testDir: './specs',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: E2E_ENVIRONMENT.isCI,
  retries: E2E_ENVIRONMENT.isCI ? 2 : 0,
  reporter: [
    E2E_ENVIRONMENT.isCI ? ['github'] : ['list'],
    ['allure-playwright', { resultsDir: 'allure-results' }],
  ],
  use: {
    trace: 'retain-on-failure',
    baseURL: WEB_BASE_URL,
  },
  projects: [
    {
      name: 'chromium',
      testIgnore: '**/*.api.spec.ts',
      use: {
        ...devices['Desktop Chrome'],
        baseURL: WEB_BASE_URL,
      },
    },
    {
      name: 'api-smoke',
      testMatch: '**/*.api.spec.ts',
      use: {
        baseURL: API_BASE_URL,
      },
    },
  ],
  webServer: [
    {
      command: 'corepack pnpm --filter @todo/api start',
      url: `${API_BASE_URL}/api/v1/health`,
      reuseExistingServer: E2E_ENVIRONMENT.reuseExistingServers,
      timeout: 120_000,
      env: {
        API_PORT: E2E_PORTS.api,
        DATABASE_URL: E2E_ENVIRONMENT.databaseUrl,
        LOG_LEVEL: 'silent',
        WEB_ORIGIN: WEB_BASE_URL,
      },
    },
    {
      command: `corepack pnpm --filter @todo/web exec vite --host 127.0.0.1 --port ${E2E_PORTS.web}`,
      url: WEB_BASE_URL,
      reuseExistingServer: E2E_ENVIRONMENT.reuseExistingServers,
      timeout: 120_000,
      env: {
        VITE_API_BASE_URL: `${API_BASE_URL}/api/v1`,
      },
    },
  ],
});
