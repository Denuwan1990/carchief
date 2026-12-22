import { test as base, expect } from '@playwright/test';

/**
 * Collects console errors, uncaught page errors, violations of the content
 * security policy and any request that leaves the local server, and fails the
 * test if one occurred.
 */
export const test = base.extend<{ pageProblems: string[] }>({
  pageProblems: [
    async ({ page, baseURL }, use) => {
      const problems: string[] = [];
      const origin = new URL(baseURL ?? 'http://localhost').origin;
      page.on('console', (message) => {
        if (message.type() === 'error') problems.push(`console error: ${message.text()}`);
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
