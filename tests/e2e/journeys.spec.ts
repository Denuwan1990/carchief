import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * The two demonstration journeys, end to end against the production build:
 * J1 finds STK165047, previews it and asks for a quote to Hambantota;
 * J2 asks for a car to be found. Requests go to local simulated services, or in
 * HTTP mode to the mock API, and the fixture fails any test that makes a
 * request outside the local server.
 */

const WIDTHS = [320, 390, 768, 1024, 1440] as const;
const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function scan(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations.map((violation) => ({
    id: violation.id,
    targets: violation.nodes.map((node) => node.target.join(' ')),
  }));
}

/** Waits for entry animations (dialog fade and slide), so axe measures the final colours. */
async function animationsSettled(page: Page) {
  // A cancelled animation rejects `finished`; it no longer affects the colours, so ignore it.
  await page.evaluate(() =>
    Promise.allSettled(document.getAnimations().map((animation) => animation.finished)),
  );
}

async function noHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

/** The details button of STK165047 in the search results (the homepage rails may list it too). */
function resultDetails(page: Page) {
  return page
    .getByRole('heading', { level: 2, name: 'Search results' })
    .locator('xpath=ancestor::section[1]')
    .getByRole('button', { name: /STK165047, view details/ });
}

async function fillContact(page: Page) {
  await page.getByRole('textbox', { name: /Full name/ }).fill('Test Buyer');
  await page.getByRole('textbox', { name: /Email address/ }).fill('buyer@example.test');
}

test.describe('J1: stock quote for STK165047 to Hambantota', () => {
  test.beforeEach(() => {
    // Widths are set per test, so the phone project would only repeat the 390 px run.
    test.skip(test.info().project.name === 'chromium-phone', 'widths are set per test');
  });

  for (const width of WIDTHS) {
    test(`search, preview, quote and confirmation at ${String(width)} px`, async ({ page, references }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const field = page.getByRole('combobox', { name: 'Stock ID, make or model' });
      await field.fill('STK165047');
      // One Enter is the whole action: a click on Search here would hide a lost first Enter.
      await field.press('Enter');
      await expect(page).toHaveURL(/q=STK165047/);

      await resultDetails(page).click();
      const preview = page.getByRole('dialog');
      await expect(preview.getByRole('heading', { name: /Suzuki Swift/ })).toBeVisible();
      await expect(preview.getByText('Right-hand drive')).toBeVisible();
      await noHorizontalScroll(page);
      await preview.getByRole('link', { name: /Request a quote for .*STK165047/ }).click();

      await expect(page).toHaveURL(/\/quote\?stock=STK165047$/);
      // After a route change focus moves to the main landmark (AppLayout contract).
      await expect(page.locator('main')).toBeFocused();
      await expect(page.getByRole('heading', { level: 1, name: 'Request a quote' })).toBeVisible();
      await expect(page.getByRole('region', { name: 'Vehicle' })).toContainText('STK165047');
      await page.getByRole('combobox', { name: /Destination country/ }).selectOption('LK');
      await page.getByRole('combobox', { name: /Port of arrival/ }).selectOption('LKHBA');
      await fillContact(page);
      await noHorizontalScroll(page);

      const send = page.getByRole('button', { name: /Send quote request|Sending/ });
      await send.click();
      // A second press while sending does nothing: the button stays busy until the reply.
      await expect(send).toHaveAttribute('aria-disabled', 'true');

      const confirmation = page.getByRole('heading', { name: 'Quote request complete (demonstration)' });
      await expect(confirmation).toBeFocused();
      await expect(page.getByText(/stock ID .*STK165047.* Hambantota, Sri Lanka/)).toBeVisible();
      await expect(page.getByText(references.quote)).toBeVisible();
      await noHorizontalScroll(page);
    });
  }

  test('in Arabic, right to left, with the stock ID kept left to right', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/quote?stock=STK165047');
    await page.getByRole('combobox', { name: 'Language' }).selectOption('ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByRole('heading', { level: 1, name: 'اطلب عرض سعر' })).toBeVisible();
    const stockId = page
      .getByRole('region', { name: 'المركبة' })
      .locator('bdi, [dir="ltr"]', { hasText: 'STK165047' });
    await expect(stockId.first()).toBeVisible();
    await page.getByRole('button', { name: 'أرسل طلب عرض السعر' }).click();
    await expect(page.getByRole('link', { name: 'اختر دولة الوجهة' })).toBeVisible();
    await noHorizontalScroll(page);
    expect(await scan(page)).toEqual([]);
  });

  test('a reserved vehicle offers sourcing or a general quote instead of a form', async ({ page }) => {
    await page.goto('/quote?stock=CCD-104312');
    await expect(page.getByRole('heading', { level: 2, name: /This vehicle is reserved/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send quote request' })).toHaveCount(0);
    await page.getByRole('link', { name: 'Find a similar car' }).click();
    await expect(page).toHaveURL(/\/find-a-car\?make=Nissan&model=X-Trail&body=suv$/);
  });
});

test.describe('J2: find a car for me', () => {
  test.beforeEach(() => {
    // Widths are set per test, so the phone project would only repeat the 390 px run.
    test.skip(test.info().project.name === 'chromium-phone', 'widths are set per test');
  });

  for (const width of WIDTHS) {
    test(`from the hero to a sourcing confirmation at ${String(width)} px`, async ({ page, references }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await page.getByRole('link', { name: 'Find a car for me' }).first().click();
      await expect(page).toHaveURL(/\/find-a-car/);
      await expect(page.locator('main')).toBeFocused();
      await expect(page.getByRole('heading', { level: 1, name: 'Find a car for me' })).toBeVisible();

      await page.getByRole('textbox', { name: 'Make' }).fill('Toyota');
      await page.getByRole('textbox', { name: 'Model' }).fill('Aqua');
      await page.getByRole('textbox', { name: 'Year from' }).fill('2018');
      await page.getByRole('textbox', { name: 'Year to' }).fill('2016');
      await page.getByRole('combobox', { name: /Destination country/ }).selectOption('KE');
      await fillContact(page);
      await page.getByRole('button', { name: 'Send sourcing request' }).click();
      await expect(
        page.getByRole('link', { name: 'Year to must be the same as or later than year from' }),
      ).toBeVisible();

      await page.getByRole('textbox', { name: 'Year to' }).fill('2021');
      await noHorizontalScroll(page);
      await page.getByRole('button', { name: 'Send sourcing request' }).click();
      await expect(
        page.getByRole('heading', { name: 'Sourcing request complete (demonstration)' }),
      ).toBeFocused();
      await expect(page.getByText(references.sourcing)).toBeVisible();
      await expect(page.getByText(/Toyota Aqua/)).toBeVisible();
    });
  }
});

test.describe('automated accessibility scan of the journey states (axe-core)', () => {
  test('quote page with validation errors', async ({ page }) => {
    await page.goto('/quote?stock=STK165047');
    await page.getByRole('button', { name: 'Send quote request' }).click();
    await expect(page.getByRole('link', { name: 'Choose a destination country' })).toBeVisible();
    expect(await scan(page)).toEqual([]);
  });

  test('general quote and sourcing pages', async ({ page }) => {
    await page.goto('/quote');
    await expect(page.getByRole('heading', { level: 1, name: 'Request a quote' })).toBeVisible();
    expect(await scan(page)).toEqual([]);
    await page.goto('/find-a-car');
    await expect(page.getByRole('heading', { level: 1, name: 'Find a car for me' })).toBeVisible();
    expect(await scan(page)).toEqual([]);
  });

  test('vehicle preview dialog', async ({ page }) => {
    await page.goto('/?q=STK165047');
    await resultDetails(page).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await animationsSettled(page);
    expect(await scan(page)).toEqual([]);
  });

  test('More filters drawer', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /More filters/ }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await animationsSettled(page);
    expect(await scan(page)).toEqual([]);
  });

  test('a buying guide', async ({ page }) => {
    await page.goto('/guides/shipping');
    await expect(page.getByRole('heading', { level: 1, name: 'Shipping to your port' })).toBeVisible();
    expect(await scan(page)).toEqual([]);
  });
});

for (const [language, notice] of [
  ['en', 'The stock ID in this link is not valid.'],
  ['ar', 'رقم المخزون في هذا الرابط غير صالح.'],
  ['fr', 'Le numéro de stock indiqué dans ce lien n’est pas valide.'],
] as const) {
  test(`a link with a false stock ID shows a short notice and never its text, in ${language}`, async ({
    page,
  }) => {
    test.skip(test.info().project.name === 'chromium-phone', 'the size is set in the test');
    await page.goto(`/quote?stock=${'W'.repeat(3000)}`);
    await page.getByRole('combobox', { name: 'Language' }).selectOption(language);
    await page.setViewportSize({ width: 320, height: 800 });
    const alert = page.getByText(notice);
    await expect(alert).toBeVisible();
    expect((await alert.boundingBox())!.height).toBeLessThanOrEqual(200);
    expect(await page.locator('main').textContent()).not.toContain('WWW');
    await noHorizontalScroll(page);
  });
}

/** Fills the contact fields that both request forms share. */
async function fillDetails(page: Page, phone: string) {
  await page.getByRole('combobox', { name: /Destination country/ }).selectOption('LK');
  await page.getByRole('combobox', { name: /Port of arrival/ }).selectOption('LKHBA');
  await page.getByRole('textbox', { name: /Full name/ }).fill('Test Buyer');
  await page.getByRole('textbox', { name: /Email address/ }).fill('buyer@example.test');
  await page.getByRole('combobox', { name: /Phone country code/ }).fill('+94');
  await expect(page.getByRole('combobox', { name: /Phone country code/ })).toHaveValue(/Sri Lanka/);
  // Leaving the field closes its list, which hides the rest of the page from assistive tools while it is open.
  await page.keyboard.press('Tab');
  await page.getByRole('textbox', { name: /Phone number/ }).fill(phone);
}

test.describe('correcting values that cannot be used', () => {
  test('a quote request keeps a long message and a wrong phone number until they are corrected', async ({
    page,
    references,
  }) => {
    await page.goto('/quote');
    await fillDetails(page, 'call me 123456 maybe');
    const message = page.getByRole('textbox', { name: /What would you like a quote for/ });
    await message.fill('a'.repeat(2001));
    await page.getByRole('button', { name: 'Send quote request' }).click();
    await page.getByRole('link', { name: 'Shorten your message to 2,000 characters or fewer' }).click();
    await expect(message).toBeFocused();
    await expect(message).toHaveValue('a'.repeat(2001));
    await message.fill('A hybrid wagon');
    await page.getByRole('link', { name: /^Use only numbers, spaces and/ }).click();
    const phone = page.getByRole('textbox', { name: /Phone number/ });
    await expect(phone).toBeFocused();
    await phone.fill('077ー123ー4567 ext 12');
    await page.getByRole('button', { name: 'Send quote request' }).click();
    await expect(page.getByText(references.quote)).toBeVisible();
  });

  test('a sourcing request asks for a budget in range, in the currency shown', async ({
    page,
    references,
  }) => {
    await page.goto('/find-a-car');
    await fillDetails(page, '77 123 4567');
    const budget = page.getByRole('textbox', { name: /Maximum budget/ });
    await budget.fill('0');
    await page.getByRole('button', { name: 'Send sourcing request' }).click();
    await page.getByRole('link', { name: /^Enter a budget from USD.1 to USD.10,000,000$/ }).click();
    await expect(budget).toBeFocused();
    await budget.fill('15,000');
    await page.getByRole('button', { name: 'Send sourcing request' }).click();
    await expect(page.getByText(references.sourcing)).toBeVisible();
  });
});

for (const language of ['en', 'ar', 'fr'] as const) {
  test(`the limits of a request form fit 320 px in ${language}`, async ({ page }) => {
    test.skip(test.info().project.name === 'chromium-phone', 'the size is set in the test');
    await page.goto('/find-a-car');
    await page.getByRole('combobox', { name: 'Language' }).selectOption(language);
    await page.setViewportSize({ width: 320, height: 800 });
    await page.locator('#sourcing-budget').fill('0');
    await page.locator('#sourcing-name').fill('a'.repeat(101));
    await page.locator('#sourcing-email').fill(`${'a'.repeat(250)}@b.co`);
    await page.locator('#sourcing-phone').fill('call 123456');
    await page.locator('#sourcing-message').fill('a'.repeat(2001));
    await page.locator('form button[type="submit"]').click();
    const problems = page.locator('main [role="alert"] a');
    await expect(problems).toHaveCount(7);
    await noHorizontalScroll(page);
    expect(await scan(page)).toEqual([]);
  });
}
