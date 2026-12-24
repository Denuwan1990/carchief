import type { Locator, Page } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * Where a navigation takes the view and focus. A new page starts at the top,
 * a link to a search shows its results, and Back and Forward return to the
 * position the visitor left, even when the page in between was shorter.
 */

const WIDTHS = [390, 1440] as const;

/** Distance of the element's top edge from the top of the viewport, as a share of the viewport height. */
const topShare = (locator: Locator) =>
  locator.evaluate((element) => element.getBoundingClientRect().top / window.innerHeight);

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

/** A footer link; on phones its group is a closed accordion that must be opened first. */
async function footerLink(page: Page, group: string, name: string | RegExp) {
  const footer = page.getByRole('contentinfo');
  const toggle = footer.getByRole('button', { name: group });
  if (await toggle.isVisible()) await toggle.click();
  return footer.getByRole('link', { name });
}

test.beforeEach(() => {
  // Widths are set per test, so the phone project would only repeat the 390 px run.
  test.skip(test.info().project.name === 'chromium-phone', 'widths are set per test');
});

for (const width of WIDTHS) {
  test.describe(`at ${String(width)} px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test('a footer link opens the new page at its heading', async ({ page }) => {
      await page.goto('/');
      await (await footerLink(page, 'Marketplace', /Find a car for me/i)).click();
      const heading = page.getByRole('heading', { level: 1, name: 'Find a car for me' });
      await expect(heading).toBeInViewport({ ratio: 1 });
      await expect(page.locator('main')).toBeFocused();
      expect(await scrollY(page)).toBe(0);
    });

    test('a link to the page already open returns to its top', async ({ page }) => {
      await page.goto('/quote?stock=STK165047');
      await expect(page.getByRole('region', { name: 'Vehicle' })).toBeVisible();
      await (await footerLink(page, 'Buying', 'Request a quote')).click();
      await expect(page).toHaveURL(/\/quote$/);
      await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
      await expect(page.locator('main')).toBeFocused();
    });

    test('links to a search show the results, from the hero and from the footer', async ({ page }) => {
      const results = page.getByRole('heading', { level: 2, name: 'All stock' });
      await page.goto('/');
      await page.getByRole('main').getByRole('link', { name: 'Browse stock' }).first().click();
      await expect(results).toBeFocused();
      await expect.poll(() => topShare(results)).toBeLessThan(0.5);
      expect(await topShare(results)).toBeGreaterThanOrEqual(0);

      await page.goto('/');
      await (await footerLink(page, 'Marketplace', 'All stock')).click();
      await expect(results).toBeFocused();
      await expect.poll(() => topShare(results)).toBeLessThan(0.5);
      expect(await topShare(results)).toBeGreaterThanOrEqual(0);
    });

    test('Back and Forward return to the position left, across a shorter page', async ({ page }) => {
      await page.goto('/');
      const link = page.getByRole('main').getByRole('link', { name: 'Shipping guide' }).last();
      await link.scrollIntoViewIfNeeded();
      await expect(link).toBeInViewport();
      // Let the scroll event that records the position fire.
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      );
      const left = await scrollY(page);
      expect(left).toBeGreaterThan(1000);
      await link.click();
      await expect(page.getByRole('heading', { level: 1, name: 'Shipping to your port' })).toBeInViewport();
      await page.goBack();
      await expect.poll(() => scrollY(page)).toBe(left);
      await page.goForward();
      await expect(page.getByRole('heading', { level: 1, name: 'Shipping to your port' })).toBeInViewport();
      expect(await scrollY(page)).toBe(0);
    });

    test('a hash link still opens the section it names', async ({ page }) => {
      await page.goto('/quote');
      await (await footerLink(page, 'Marketplace', 'Latest arrivals')).click();
      const heading = page.getByRole('heading', { level: 2, name: 'Latest arrivals' });
      await expect(heading).toBeFocused();
      await expect(heading).toBeInViewport({ ratio: 1 });
    });

    test('an address with a section opens at that section, also after a reload', async ({ page }) => {
      const heading = page.locator('#how-heading');
      const expectAtSection = async () => {
        await expect(heading).toBeFocused();
        await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);
        await expect.poll(() => topShare(heading)).toBeLessThan(0.5);
        expect(await topShare(heading)).toBeGreaterThanOrEqual(0);
      };
      await page.goto('/#how-heading');
      await expectAtSection();
      await page.reload();
      await expectAtSection();
    });
  });
}

/** What Back must leave behind: no dialog, a page that scrolls, and focus on something. */
async function expectNothingOpen(page: Page) {
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => getComputedStyle(document.documentElement).overflowY))
    .not.toBe('hidden');
  await expect.poll(() => page.evaluate(() => document.activeElement === document.body)).toBe(false);
}

/**
 * Opens a search from the homepage. The address changes before the results heading takes the
 * focus, so a test that focuses something in between would lose it again, as designed.
 */
async function openToyotaSearch(page: Page) {
  await page.goto('/');
  await page.locator('main a[href="/?make=Toyota"]').first().click();
  await expect(page).toHaveURL('/?make=Toyota');
  await expect(page.locator('#search-results-heading')).toBeFocused();
}
const details = (scope: Page | Locator) => scope.getByRole('button', { name: /view details/ });

for (const width of WIDTHS) {
  test.describe(`Back at ${String(width)} px closes what is open`, () => {
    test.use({ viewport: { width, height: width === 390 ? 844 : 900 } });

    test('a preview from a card that stays: focus returns to that card', async ({ page }) => {
      await openToyotaSearch(page);
      const card = details(page.getByRole('main')).last();
      await card.click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.goBack();
      await expect(page).toHaveURL('/');
      await expectNothingOpen(page);
      await expect(card).toBeFocused();
    });

    test('a preview from a result that is gone: focus goes to main', async ({ page }) => {
      await openToyotaSearch(page);
      const results = page.locator('section[aria-labelledby="search-results-heading"]');
      await details(results).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.goBack();
      await expect(page).toHaveURL('/');
      await expectNothingOpen(page);
      await expect(page.locator('main')).toBeFocused();
    });

    test('More filters: focus returns to its button', async ({ page }) => {
      await openToyotaSearch(page);
      const filters = page.getByRole('search').getByRole('button', { name: /^More filters/ });
      await filters.click();
      await expect(page.getByRole('dialog', { name: 'More filters' })).toBeVisible();
      await page.goBack();
      await expect(page).toHaveURL('/');
      await expectNothingOpen(page);
      await expect(filters).toBeFocused();
    });

    test('keeps the focus that is still there', async ({ page }) => {
      await openToyotaSearch(page);
      const saved = page.getByRole('banner').getByRole('button', { name: /^Saved/ });
      await saved.focus();
      await page.goBack();
      await expect(page).toHaveURL('/');
      // Long enough for a late correction of the focus to show itself.
      await page.waitForTimeout(500);
      await expect(saved).toBeFocused();
    });
  });
}

test('Back closes an open header panel', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openToyotaSearch(page);
  const help = page.getByRole('banner').getByRole('button', { name: 'Help' }).first();
  await help.click();
  await expect(help).toHaveAttribute('aria-expanded', 'true');
  await page.goBack();
  await expect(page).toHaveURL('/');
  await expect(help).toHaveAttribute('aria-expanded', 'false');
});

test.describe('Back with the phone menu open', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('closes the menu and moves focus to the earlier page', async ({ page }) => {
    await page.goto('/guides');
    await page.locator('main a[href="/guides/how-to-buy"]').first().click();
    await expect(page).toHaveURL('/guides/how-to-buy');
    await page.getByRole('banner').getByRole('button', { name: 'Menu' }).click();
    await expect(page.getByRole('dialog', { name: 'Menu' })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL('/guides');
    await expectNothingOpen(page);
    await expect(page.locator('main')).toBeFocused();
  });
});

test('the skip link keeps a confirmation on screen', async ({ page, references }) => {
  await page.goto('/quote?stock=STK165047');
  await page.getByRole('combobox', { name: /Destination country/ }).selectOption('LK');
  await page.getByRole('combobox', { name: /Port of arrival/ }).selectOption('LKHBA');
  await page.getByRole('textbox', { name: /Full name/ }).fill('Test Buyer');
  await page.getByRole('textbox', { name: /Email address/ }).fill('buyer@example.test');
  await page.getByRole('button', { name: 'Send quote request' }).click();
  await expect(page.getByText(references.quote)).toBeVisible();
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await skip.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await expect(page.getByText(references.quote)).toBeVisible();
});

test('the address of the skip link opens the page at its start, not at its first control', async ({
  page,
}) => {
  await page.goto('/guides/shipping#main-content');
  await expect(page.locator('main')).toBeFocused();
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 });
});

test.describe('an address with a malformed fragment', () => {
  test('keeps the page, its header and a typed draft', async ({ page }) => {
    await page.goto('/');
    await (await footerLink(page, 'Buying', 'Request a quote')).click();
    const name = page.getByRole('textbox', { name: /Full name/ });
    await name.fill('Test Buyer');
    await page.evaluate(() => {
      window.location.hash = '#%';
    });
    await expect(page).toHaveURL(/#%$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Request a quote' })).toBeVisible();
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('contentinfo')).toBeVisible();
    await expect(name).toHaveValue('Test Buyer');
  });

  test('still opens when Back returns to it', async ({ page }) => {
    await page.goto('/quote#%');
    await (await footerLink(page, 'Marketplace', /Find a car for me/i)).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Find a car for me' })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1, name: 'Request a quote' })).toBeVisible();
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.locator('main')).toBeFocused();
  });
});
