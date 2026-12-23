import { defineConfig, devices } from '@playwright/test';

import baseConfig from './playwright.config';
import type { DataSourceOptions } from './tests/e2e/fixtures';

const PORT = 4174;
/** Not the port of `npm run mock-api`, so a mock that is already running is never used or stopped. */
const MOCK_PORT = 8788;

/** Sent by the browser of the test and never by the application. The mock reads it only with --allow-scenarios. */
const withScenario = (scenario: string) => ({ extraHTTPHeaders: { 'X-Mock-Scenario': scenario } });

/**
 * HTTP mode: the same journeys as in local mode, and the tests that only make
 * sense with a service, against the mock API. `npm run test:e2e:http` builds first.
 */
export default defineConfig<DataSourceOptions>({
  ...baseConfig,
  testDir: './tests',
  testMatch: ['e2e/**/*.spec.ts', 'e2e-http/**/*.spec.ts'],
  projects: [
    ...(baseConfig.projects ?? []),
    // The journeys again, for a stock whose reference data lists no stock IDs, or only some of them.
    ...(['no-stock-ids', 'partial-stock-ids'] as const).map((scenario) => ({
      name: `chromium-${scenario}`,
      testMatch: ['e2e/{journeys,saved-and-compare,search-url,vehicle-details}.spec.ts'],
      use: { ...devices['Desktop Chrome'], ...withScenario(scenario), listsStockIds: false },
    })),
  ],
  outputDir: 'test-results/http',
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report/http' }]],
  use: { ...baseConfig.use, baseURL: `http://localhost:${PORT}`, dataSource: 'http' },
  webServer: [
    {
      command: `node tools/mock-api/start.mjs --port ${MOCK_PORT} --allow-scenarios`,
      url: `http://127.0.0.1:${MOCK_PORT}/api/v1/reference-data`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
    {
      command: 'npm run preview:http',
      env: { MOCK_API_PORT: String(MOCK_PORT) },
      url: `http://localhost:${PORT}`,
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
