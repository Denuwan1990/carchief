import { test as base, expect } from '@playwright/test';

/** What differs between the two data sources. The rest of a shared test is the same for both. */
export interface DataSourceOptions {
  /** `http` in playwright.http.config.ts, where the page speaks to the mock API. */
  readonly dataSource: 'local' | 'http';
  /** False when the service leaves the list of stock IDs out, as a large stock would. */
  readonly listsStockIds: boolean;
}

interface Fixtures extends DataSourceOptions {
  /** The reference that a confirmation shows: the first of this page in local mode, a random one from the mock. */
  readonly references: { readonly quote: string | RegExp; readonly sourcing: string | RegExp };
  /** Parts of addresses whose failure the test causes. Only their "failed to load" messages are allowed. */
  readonly expectedFailures: string[];
  readonly pageProblems: string[];
}

/**
 * Collects console errors, uncaught page errors, violations of the content
 * security policy and any request that leaves the local server, and fails the
 * test if one occurred.
 */
export const test = base.extend<Fixtures>({
  dataSource: ['local', { option: true }],
  listsStockIds: [true, { option: true }],
  references: async ({ dataSource }, use) => {
    await use(
      dataSource === 'local'
        ? { quote: 'DEMO-Q-0001', sourcing: 'DEMO-S-0001' }
        : { quote: /DEMO-Q-[0-9A-Z]{8}/, sourcing: /DEMO-S-[0-9A-Z]{8}/ },
    );
  },
  // eslint-disable-next-line no-empty-pattern -- Playwright reads the needed fixtures from this pattern.
  expectedFailures: async ({}, use) => {
    await use([]);
  },
  /**
   * In local mode the site is there as soon as the page has loaded. In HTTP mode
   * it follows its reference data, so opening a page waits for it. A test about
   * that moment passes `waitUntil` and gets no extra wait.
   */
  page: async ({ page, dataSource }, use) => {
    if (dataSource === 'http') {
      const shown = page.locator('#main-content');
      const goto = page.goto.bind(page);
      const reload = page.reload.bind(page);
      page.goto = async (url, options) => {
        const response = await goto(url, options);
        if (options?.waitUntil === undefined) await shown.waitFor();
        return response;
      };
      page.reload = async (options) => {
        const response = await reload(options);
        if (options?.waitUntil === undefined) await shown.waitFor();
        return response;
      };
    }
    await use(page);
  },
  pageProblems: [
    async ({ page, baseURL, expectedFailures }, use) => {
      const problems: string[] = [];
      const origin = new URL(baseURL ?? 'http://localhost').origin;
      page.on('console', (message) => {
        if (message.type() !== 'error') return;
        const isExpected =
          message.text().startsWith('Failed to load resource') &&
          expectedFailures.some((address) => message.location().url.includes(address));
        if (!isExpected) problems.push(`console error: ${message.text()}`);
      });
      page.on('pageerror', (error) => problems.push(`page error: ${error.message}`));
      page.on('request', (request) => {
        const url = request.url();
        if (!url.startsWith(origin) && !url.startsWith('data:')) problems.push(`external request: ${url}`);
      });
      await page.exposeFunction('reportPolicyViolation', (text: string) => {
        problems.push(`content policy: ${text}`);
      });
      await page.addInitScript(() => {
        const { reportPolicyViolation } = window as unknown as {
          reportPolicyViolation: (text: string) => void;
        };
        document.addEventListener('securitypolicyviolation', (event) => {
          reportPolicyViolation(`${event.effectiveDirective} ${event.blockedURI} ${event.sourceFile}`);
        });
      });
      await use(problems);
      expect(problems).toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
