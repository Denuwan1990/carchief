import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import type { Scenario } from '../../tools/mock-api/scenarios';
import { expect } from '../e2e/fixtures';

/**
 * Makes the mock API behave in a chosen way from now on, or normally again with
 * null. The header comes from the browser of the test, never from the application.
 */
export async function serviceIs(page: Page, scenario: Scenario | null) {
  await page.setExtraHTTPHeaders(scenario === null ? {} : { 'X-Mock-Scenario': scenario });
}

export interface SentRequest {
  readonly key: string | undefined;
  readonly body: unknown;
}

/** The requests that the page sends to a request endpoint, in order. */
export function recordSent(page: Page, path: '/quote-requests' | '/sourcing-requests'): SentRequest[] {
  const sent: SentRequest[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'POST' || !request.url().endsWith(`/api/v1${path}`)) return;
    sent.push({ key: request.headers()['idempotency-key'], body: request.postDataJSON() });
  });
  return sent;
}

export async function fillQuote(page: Page) {
  await page.getByRole('combobox', { name: /Destination country/ }).selectOption('LK');
  await page.getByRole('combobox', { name: /Port of arrival/ }).selectOption('LKHBA');
  await page.getByRole('textbox', { name: /Full name/ }).fill('Test Buyer');
  await page.getByRole('textbox', { name: /Email address/ }).fill('buyer@example.test');
}

export async function expectNoSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

export async function expectNoAxeViolations(page: Page) {
  // Measure the final colours, not those of an entry animation.
  await page.evaluate(() =>
    Promise.allSettled(document.getAnimations().map((animation) => animation.finished)),
  );
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map((node) => node.target) }))).toEqual([]);
}
