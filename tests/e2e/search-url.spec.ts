import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

async function searchFor(page: Page, text: string) {
  const field = page.getByRole('combobox', { name: 'Stock ID, make or model' });
  await field.fill(text);
  // The suggestions list is open while typing; Enter commits the typed text and closes it.
  await field.press('Enter');
  await page.getByRole('search', { name: 'Search vehicles' }).getByRole('button', { name: 'Search' }).click();
}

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
  }) => {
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
