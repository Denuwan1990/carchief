import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function scan(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    targets: violation.nodes.map((node) => node.target.join(' ')),
  }));
}

/** Waits for entry animations (dialog fade and slide), so axe measures the final colours, not a frame mid-fade. */
async function animationsSettled(page: Page) {
  // A cancelled animation rejects `finished`; it no longer affects the colours, so ignore it.
  await page.evaluate(() =>
    Promise.allSettled(document.getAnimations().map((animation) => animation.finished)),
  );
}

async function compareThree(page: Page) {
  const buttons = page
    .locator('#latest-heading')
    .locator('xpath=ancestor::section[1]')
    .getByRole('button', { name: /^Compare / });
  for (let index = 0; index < 3; index += 1) await buttons.nth(index).click();
}

/**
 * Automated checks find a subset of WCAG failures. Passing them means "no
 * detected violations" on these states, not conformance.
 */
test.describe('automated accessibility scan (axe-core)', () => {
  test('homepage in English', async ({ page }) => {
    await page.goto('/');
    expect(await scan(page)).toEqual([]);
  });

  test('homepage in Arabic', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('combobox', { name: 'Language' }).selectOption('ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    expect(await scan(page)).toEqual([]);
  });

  test('homepage on a 390 px phone', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    expect(await scan(page)).toEqual([]);
  });

  test('search results for STK165047 with a destination', async ({ page }) => {
    await page.goto('/?q=STK165047');
    await page.getByRole('radio', { name: /Hambantota/ }).check();
    await expect(page.getByRole('heading', { level: 2, name: 'Search results' })).toBeVisible();
    expect(await scan(page)).toEqual([]);
  });

  test('no results', async ({ page }) => {
    await page.goto('/?q=zzzz');
    await expect(page.getByText('No vehicles match your search')).toBeVisible();
    expect(await scan(page)).toEqual([]);
  });

  test('more filters drawer open', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'More filters' }).click();
    await expect(page.getByRole('dialog', { name: 'More filters' })).toBeVisible();
    await animationsSettled(page);
    expect(await scan(page)).toEqual([]);
  });

  test('compare tray full and comparison table open', async ({ page }) => {
    await page.goto('/');
    await compareThree(page);
    await expect(page.locator('#compare-tray')).toContainText('3 of 3 selected');
    expect(await scan(page)).toEqual([]);
    await page.getByRole('button', { name: 'Compare now' }).click();
    await expect(page.getByRole('dialog', { name: 'Compare vehicles' })).toBeVisible();
    await animationsSettled(page);
    expect(await scan(page)).toEqual([]);
  });

  test('interim page and not found page', async ({ page }) => {
    await page.goto('/info/payments');
    expect(await scan(page)).toEqual([]);
    await page.goto('/missing');
    expect(await scan(page)).toEqual([]);
  });
});
