import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * What a visit remembers: choices survive a reload (session storage), and
 * unsent requests survive moving around the site (memory only).
 */

declare global {
  interface Window {
    /** Direction and language of the page at the moment React first added content. */
    firstContent?: { dir: string; lang: string };
  }
}

const storedText = (page: Page) =>
  page.evaluate(() => [sessionStorage, localStorage].flatMap((area) => Object.entries(area)).join());

test.describe('preferences', () => {
  test('language, currency and destination survive a reload and end with the tab', async ({
    page,
    context,
  }) => {
    await page.goto('/quote');
    await page.getByRole('combobox', { name: 'Currency' }).selectOption('JPY');
    await page.getByRole('combobox', { name: /Destination country/ }).selectOption('LK');
    await page.getByRole('combobox', { name: /Port of arrival/ }).selectOption('LKHBA');
    await page.getByRole('combobox', { name: 'Language' }).selectOption('fr');

    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
    await expect(page.getByRole('combobox', { name: 'Devise' })).toHaveValue('JPY');
    await expect(page.locator('main select').first()).toHaveValue('LK');
    await expect(page.locator('main select').nth(1)).toHaveValue('LKHBA');

    const other = await context.newPage();
    await other.goto('/quote');
    await expect(other.locator('html')).toHaveAttribute('lang', 'en');
    await expect(other.locator('main select').first()).toHaveValue('');
  });

  test('a stored Arabic page is right to left from its first content', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('combobox', { name: 'Language' }).selectOption('ar');
    await page.addInitScript(() => {
      const seen = new MutationObserver(() => {
        if (!document.querySelector('main')) return;
        const { dir, lang } = document.documentElement;
        window.firstContent = { dir, lang };
        seen.disconnect();
      });
      seen.observe(document, { childList: true, subtree: true });
    });
    await page.reload();
    await expect(page.getByRole('heading', { level: 1 })).toBeAttached();
    expect(await page.evaluate(() => window.firstContent)).toEqual({ dir: 'rtl', lang: 'ar' });
  });

  test('unreadable stored choices give the defaults, not a broken page', async ({ page }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem('carchief.language', '{not json');
      sessionStorage.setItem('carchief.currency', JSON.stringify({ version: 1, value: 'XXX' }));
      sessionStorage.setItem(
        'carchief.destination',
        JSON.stringify({ version: 1, value: { countryCode: 'ZZ', portId: 'NOPE' } }),
      );
    });
    await page.goto('/quote');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('combobox', { name: 'Currency' })).toHaveValue('USD');
    await expect(page.getByRole('combobox', { name: /Destination country/ })).toHaveValue('');
  });
});

test.describe('request drafts', () => {
  test('a quote draft survives a visit to another page and browser Back, and a reload removes it', async ({
    page,
    dataSource,
  }) => {
    await page.goto('/quote?stock=STK165047');
    const name = page.getByRole('textbox', { name: /Full name/ });
    await name.fill('Test Buyer');
    await page.getByRole('textbox', { name: /Email address/ }).fill('buyer@example.test');

    // In HTTP mode the photograph has no credit link of its own (see photographs.spec.ts).
    const footer = page.getByRole('contentinfo');
    const group = footer.getByRole('button', { name: 'Legal' });
    if (dataSource === 'http' && (await group.isVisible())) await group.click();
    await (
      dataSource === 'http'
        ? footer.getByRole('link', { name: 'Image credits' })
        : page.getByRole('main').getByRole('link', { name: 'Photo credits' })
    ).click();
    // The address changes before the new page is drawn. Going back sooner would never leave the form.
    await expect(page.getByRole('heading', { level: 1, name: 'Image credits' })).toBeVisible();
    await page.goBack();
    await expect(name).toHaveValue('Test Buyer');
    await expect(page.getByText('This is your unsent draft from earlier in this visit.')).toBeVisible();
    // Contact details never reach browser storage.
    expect(await storedText(page)).not.toMatch(/Test Buyer|example\.test/);

    await page.reload();
    await expect(name).toHaveValue('');
  });

  test('Clear draft asks first, empties the form and keeps focus on the page', async ({ page }) => {
    await page.goto('/find-a-car');
    const name = page.getByRole('textbox', { name: /Full name/ });
    await name.fill('Test Buyer');
    const clear = page.getByRole('main').getByRole('button', { name: 'Clear draft' });
    await clear.click();
    const dialog = page.getByRole('dialog', { name: 'Clear this draft?' });
    await dialog.getByRole('button', { name: 'Keep draft' }).click();
    await expect(name).toHaveValue('Test Buyer');
    await expect(clear).toBeFocused();

    await clear.click();
    await dialog.getByRole('button', { name: 'Clear draft' }).click();
    await expect(name).toHaveValue('');
    await expect(clear).toBeFocused();
    await expect(clear).toHaveAttribute('aria-disabled', 'true');
  });
});
