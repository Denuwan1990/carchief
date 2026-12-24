import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

const keyword = (page: Page) => page.getByRole('combobox', { name: 'Stock ID, make or model' });

/** Types a search and presses Enter once. Nothing else: a second key or click would hide a lost first Enter. */
async function searchFor(page: Page, text: string) {
  await keyword(page).fill(text);
  await keyword(page).press('Enter');
}

const historyLength = (page: Page) => page.evaluate(() => window.history.length);
const chips = (page: Page) => page.getByRole('group', { name: 'Applied filters' });

test.describe('search state in the URL', () => {
  test('finds STK165047, keeps it on reload and follows Back and Forward', async ({ page }) => {
    await page.goto('/');
    await searchFor(page, 'STK165047');
    await expect(page).toHaveURL('/?q=STK165047');
    const results = page.getByRole('heading', { level: 2, name: 'Search results' });
    await expect(results).toBeFocused();
    await expect(page.getByText('1 vehicle matches')).toBeVisible();

    await page.reload();
    await expect(results).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Stock ID, make or model' })).toHaveValue('STK165047');

    await page.goBack();
    await expect(page).toHaveURL('/');
    await expect(results).toHaveCount(0);

    await page.goForward();
    await expect(page).toHaveURL('/?q=STK165047');
    await expect(results).toBeVisible();
  });

  test('choosing the exact stock ID suggestion searches at once, with one history entry', async ({
    page,
    listsStockIds,
  }) => {
    test.skip(!listsStockIds, 'without the list there is nothing to suggest');
    await page.goto('/');
    const field = page.getByRole('combobox', { name: 'Stock ID, make or model' });
    await field.pressSequentially('STK1650');
    await field.press('ArrowDown');
    await field.press('Enter');
    await expect(page).toHaveURL('/?q=STK165047');
    await expect(page.getByRole('heading', { level: 2, name: 'Search results' })).toBeFocused();
    await expect(page.getByText('1 vehicle matches')).toBeVisible();

    // Pressing Search out of habit changes nothing and adds no history entry.
    await page
      .getByRole('search', { name: 'Search vehicles' })
      .getByRole('button', { name: 'Search' })
      .click();
    await page.goBack();
    await expect(page).toHaveURL('/');
  });

  test('corrects an invalid link, says so, and keeps the valid part', async ({ page }) => {
    await page.goto('/?q=Swift&yearFrom=abc');
    await expect(page.getByRole('heading', { name: 'We adjusted your search link' })).toBeVisible();
    await expect(page).toHaveURL('/?q=Swift');
    await expect(page.getByRole('heading', { level: 2, name: 'Search results' })).toBeVisible();
  });

  test('never leaves a silent zero: no results offers a next step', async ({ page }) => {
    await page.goto('/?q=zzzz');
    await expect(page.getByText('No vehicles match your search')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Remove the last filter' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Find a car for me' }).first()).toBeVisible();
    // Removing the only filter widens to all stock rather than closing the results.
    await page.getByRole('button', { name: 'Remove the last filter' }).click();
    await expect(page).toHaveURL('/?browse=all');
    await expect(page.getByRole('heading', { level: 2, name: 'All stock' })).toBeVisible();
  });

  test('browse all shows every listing', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: 'Browse stock' }).first().click();
    await expect(page).toHaveURL('/?browse=all');
    await expect(page.getByRole('heading', { level: 2, name: 'All stock' })).toBeVisible();
  });
});

test.describe('one Enter searches typed text', () => {
  for (const [text, url, count] of [
    ['STK165047', '/?q=STK165047', '1 vehicle matches'],
    ['Toyota', '/?q=Toyota', '6 vehicles match'],
    ['zzzz', '/?q=zzzz', 'No vehicles match'],
  ] as const) {
    test(`"${text}": one history entry, closed list, focus on the results`, async ({ page }) => {
      await page.goto('/');
      await expect(keyword(page)).toBeVisible();
      const before = await historyLength(page);
      await keyword(page).click();
      await page.keyboard.type(text);
      await expect(page.getByRole('listbox')).toBeVisible();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(url);
      await expect(page.getByRole('heading', { level: 2, name: 'Search results' })).toBeFocused();
      await expect(page.getByRole('status').filter({ hasText: count })).toBeVisible();
      await expect(page.getByRole('listbox')).toHaveCount(0);
      expect(await historyLength(page)).toBe(before + 1);
      await page.goBack();
      await expect(page).toHaveURL('/');
    });
  }

  for (const [language, label] of [
    ['fr', 'Résultats de recherche'],
    ['ar', 'نتائج البحث'],
  ] as const) {
    test(`in ${language}`, async ({ page }) => {
      await page.goto('/');
      await page.getByRole('combobox', { name: 'Language' }).selectOption(language);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      const field = page.getByRole('search').getByRole('combobox').first();
      await field.fill('STK165047');
      await field.press('Enter');
      await expect(page).toHaveURL('/?q=STK165047');
      await expect(page.getByRole('heading', { level: 2, name: label })).toBeFocused();
    });
  }

  test('corrects "stk 165047" without opening the list again', async ({ page }) => {
    await page.goto('/');
    await searchFor(page, 'stk 165047');
    await expect(page).toHaveURL('/?q=STK165047');
    await expect(page.getByRole('heading', { level: 2, name: 'Search results' })).toBeFocused();
    await expect(keyword(page)).toHaveValue('STK165047');
    await expect(page.getByRole('listbox')).toHaveCount(0);
  });

  test('a mouse resting where the list opens does not change what Enter searches', async ({ page }) => {
    await page.goto('/');
    await keyword(page).scrollIntoViewIfNeeded();
    const box = (await keyword(page).boundingBox())!;
    await page.mouse.click(box.x + 40, box.y + box.height / 2);
    await page.mouse.move(box.x + 40, box.y + box.height + 30);
    await page.keyboard.type('Toyota');
    await expect(page.getByRole('listbox')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/?q=Toyota');
  });
});

test.describe('searching what a card shows', () => {
  test('a full title finds its vehicles, and the longest one is not cut', async ({ page }) => {
    await page.goto('/');
    await searchFor(page, '2021 Toyota Sienta G');
    await expect(page.getByText('2 vehicles match')).toBeVisible();
    await searchFor(page, '2023 Mitsubishi Outlander PHEV P Executive Package Seven-Seat S-AWC');
    await expect(page.getByText('1 vehicle matches')).toBeVisible();
    await expect(page.getByText('We adjusted your search link')).toHaveCount(0);
  });

  test('the six digits of a stock ID find the vehicle', async ({ page }) => {
    await page.goto('/');
    await searchFor(page, '165047');
    await expect(page).toHaveURL('/?q=STK165047');
    await expect(page.getByText('1 vehicle matches')).toBeVisible();
  });
});

test.describe('a stock ID search and other filters', () => {
  test('clears the filters it ignores, and Back brings them back', async ({ page }) => {
    await page.goto('/?make=Honda');
    await expect(chips(page)).toContainText('Honda');
    await searchFor(page, 'STK165047');
    await expect(page).toHaveURL('/?q=STK165047');
    await expect(page.getByText('1 vehicle matches')).toBeVisible();
    await expect(chips(page)).not.toContainText('Honda');
    await expect(page.getByRole('combobox', { name: 'Make', exact: true })).toHaveValue('');
    await page.goBack();
    await expect(page).toHaveURL('/?make=Honda');
    await expect(chips(page)).toContainText('Honda');
    await expect(page.getByText('2 vehicles match')).toBeVisible();
  });

  test('an old link with both shows the vehicle without a contradicting chip or a notice', async ({
    page,
  }) => {
    await page.goto('/?q=STK165047&make=Honda&location=GB');
    await expect(page).toHaveURL('/?q=STK165047');
    await expect(page.getByText('1 vehicle matches')).toBeVisible();
    await expect(chips(page).getByRole('button', { name: /^Remove filter/ })).toHaveCount(1);
    await expect(page.getByText('We adjusted your search link')).toHaveCount(0);
  });
});

test.describe('campaign parameters', () => {
  test('stay in the address of the landing page without a warning', async ({ page }) => {
    const landing = '/?utm_source=mail&utm_campaign=spring&gclid=1&fbclid=2';
    await page.goto(landing);
    await expect(page.getByRole('heading', { level: 2, name: 'Latest arrivals' })).toBeVisible();
    await expect(page).toHaveURL(landing);
    await expect(page.getByText('We adjusted your search link')).toHaveCount(0);
    // The next search is a new address of its own.
    await searchFor(page, 'Toyota');
    await expect(page).toHaveURL('/?q=Toyota');
  });

  test('a wrong search value beside them is still explained', async ({ page }) => {
    await page.goto('/?utm_source=mail&make=Ferrari&body=suv');
    await expect(page.getByRole('heading', { name: 'We adjusted your search link' })).toBeVisible();
    await expect(page.getByText(/^One value in the link was not valid/)).toBeVisible();
    await expect(page).toHaveURL('/?body=suv&utm_source=mail');
  });
});

test('the year list follows the calendar', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-03-01T12:00:00Z'));
  await page.goto('/');
  const from = page.getByRole('group', { name: 'Year' }).getByRole('combobox', { name: 'From' });
  await expect(from.getByRole('option', { name: '2028' })).toHaveCount(1);
  await from.selectOption('2027');
  await page.getByRole('search').getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page).toHaveURL('/?yearFrom=2027');
});

test('the Stock in Japan footer link shows vehicles held in Japan', async ({ page }) => {
  await page.goto('/');
  const hubs = page.getByRole('contentinfo').getByRole('link', { name: 'Stock in Japan' });
  // Footer groups are accordions on a phone.
  if (!(await hubs.isVisible())) {
    await page.getByRole('contentinfo').getByRole('button', { name: 'Export hubs and ports' }).click();
  }
  await hubs.click();
  await expect(page).toHaveURL('/?location=JP');
  await expect(chips(page)).toContainText('Held in Japan');
  const results = page.getByRole('region', { name: 'Search results' });
  await expect(results.getByRole('article')).toHaveCount(12);
  // The four vehicles held in the United Arab Emirates, Thailand and the United Kingdom.
  await expect(results.getByText(/CCD-104(233|801|802|804)/)).toHaveCount(0);
});

test('tabs, history and bookmarks tell searches and vehicles apart', async ({ page }) => {
  await page.goto('/');
  await searchFor(page, 'STK165047');
  await expect(page).toHaveTitle('STK165047: vehicle search | CarChief');
  await page.goto('/?make=Toyota');
  await expect(page).toHaveTitle('Toyota: vehicle search | CarChief');
  await page.goto('/quote?stock=STK165047');
  await expect(page).toHaveTitle('Request a quote, STK165047 | CarChief');
  await page.goBack();
  await expect(page).toHaveTitle('Toyota: vehicle search | CarChief');
});
