import type { Locator, Page } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * Phone country and number on the request forms: the two controls line up in
 * every state, and the country is found by name or calling code with the
 * keyboard, independently of the delivery destination.
 */

const country = (page: Page) => page.locator('#quote-dial');
const phone = (page: Page) => page.locator('#quote-phone');
/** Input text without the invisible direction isolates around the calling code. */
const shownValue = async (field: Locator) => (await field.inputValue()).replace(/[\u2066-\u2069]/g, '');

async function box(locator: Locator) {
  const found = await locator.boundingBox();
  if (found === null) throw new Error('The control is not visible.');
  return found;
}

async function noHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

async function expectAligned(page: Page) {
  const [first, second] = [await box(country(page)), await box(phone(page))];
  expect(Math.abs(first.y - second.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(first.height - second.height)).toBeLessThanOrEqual(1);
}

test.beforeEach(() => {
  test.skip(test.info().project.name === 'chromium-phone', 'widths are set per test');
});

test.describe('phone country and number line up', () => {
  for (const width of [768, 1024, 1440]) {
    test(`side by side with the hint and with errors at ${String(width)} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/quote');
      await expect(page.getByText('Optional when we reply by email.')).toBeVisible();
      await expectAligned(page);
      await page.getByRole('radio', { name: 'WhatsApp' }).check();
      await expectAligned(page);
      await page.getByRole('button', { name: 'Send quote request' }).click();
      await expect(country(page)).toHaveAttribute('aria-invalid', 'true');
      await expectAligned(page);
      // Only one field still has a message.
      await phone(page).fill('712345678');
      await expectAligned(page);
      await noHorizontalScroll(page);
    });
  }

  for (const width of [320, 390]) {
    test(`stacked at ${String(width)} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/quote');
      const [first, second] = [await box(country(page)), await box(phone(page))];
      expect(second.y).toBeGreaterThan(first.y + first.height);
      expect(Math.abs(first.width - second.width)).toBeLessThanOrEqual(1);
      await noHorizontalScroll(page);
    });
  }

  for (const [language, hint] of [
    ['fr', 'Facultatif si nous répondons par e-mail.'],
    ['ar', 'اختياري إذا كان الرد بالبريد الإلكتروني.'],
  ] as const) {
    test(`in ${language}`, async ({ page }) => {
      await page.setViewportSize({ width: 768, height: 900 });
      await page.goto('/quote');
      await page.getByRole('combobox', { name: 'Language' }).selectOption(language);
      await expect(page.getByText(hint)).toBeVisible();
      await expectAligned(page);
      const [first, second] = [await box(country(page)), await box(phone(page))];
      if (language === 'ar') expect(first.x).toBeGreaterThan(second.x);
      else expect(first.x).toBeLessThan(second.x);
      await noHorizontalScroll(page);
    });
  }
});

/**
 * Brings the field into view and lets that scroll finish: like native pickers,
 * the list closes when the page scrolls under it.
 */
async function bringIntoView(page: Page) {
  await country(page).scrollIntoViewIfNeeded();
  await page.evaluate(
    () =>
      new Promise((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(resolve));
      }),
  );
}

test.describe('phone country list', () => {
  test('is found by name with the keyboard and stays apart from the destination', async ({ page }) => {
    await page.goto('/quote');
    await page.getByRole('combobox', { name: /Destination country/ }).selectOption('LK');
    await expect(country(page)).toHaveValue('');
    await bringIntoView(page);
    await country(page).focus();
    await page.keyboard.type('united king');
    await expect(page.getByRole('option')).toHaveCount(1);
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect.poll(() => shownValue(country(page))).toBe('United Kingdom (+44)');
    await expect(country(page)).toBeFocused();
    await expect(page.getByRole('combobox', { name: /Destination country/ })).toHaveValue('LK');
    await page.keyboard.press('Tab');
    await expect(phone(page)).toBeFocused();
  });

  test('is found by calling code; countries that share a code stay separate', async ({ page }) => {
    await page.goto('/quote');
    await bringIntoView(page);
    await country(page).fill('+7');
    await expect(page.getByRole('option', { name: /Kazakhstan/ })).toBeVisible();
    await expect(page.getByRole('option', { name: /Russia/ })).toBeVisible();
    await page.getByRole('option', { name: /Kazakhstan/ }).click();
    await expect.poll(() => shownValue(country(page))).toBe('Kazakhstan (+7)');
  });

  test('accepts the calling code a browser fills in', async ({ page }) => {
    await page.goto('/quote');
    await country(page).fill('+94');
    await expect.poll(() => shownValue(country(page))).toBe('Sri Lanka (+94)');
  });

  test('opens the whole list from the button at 320 px without horizontal scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/quote');
    await bringIntoView(page);
    await page.getByRole('button', { name: /Show countries/ }).click();
    const list = page.getByRole('listbox');
    await expect(list).toBeVisible();
    await expect(list.getByRole('option')).toHaveCount(245);
    await noHorizontalScroll(page);
    await page.keyboard.press('Escape');
    await expect(list).toBeHidden();
  });
});
