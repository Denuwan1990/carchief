import { expect, test } from '@playwright/test';

test.describe('confirmations and dialogs', () => {
  test('confirmations never cover a dialog that opens after them', async ({ page }) => {
    await page.goto('/');
    const latest = page.getByRole('region', { name: 'Latest arrivals' });
    const compare = latest.getByRole('button', { name: /^Compare / });
    const notifications = page.getByRole('region', { name: 'Notifications' });

    await compare.nth(0).click();
    await compare.nth(1).click();
    // One message about the comparison at a time: the newer one says the same and more.
    await expect(notifications.getByRole('listitem')).toHaveCount(1);
    await expect(notifications).toContainText('2 of 3');

    await page
      .getByRole('region', { name: 'Vehicle comparison' })
      .getByRole('button', { name: /^Compare now/ })
      .click();
    await expect(page.getByRole('dialog', { name: 'Compare vehicles' })).toBeVisible();
    await expect(page.locator('[data-toast-id]')).toHaveCount(0);
    await page.keyboard.press('Escape');

    await compare.nth(2).click();
    await expect(page.locator('[data-toast-id]')).toHaveCount(1);
    await page.getByRole('button', { name: /^More filters/ }).click();
    await expect(page.getByRole('dialog', { name: 'More filters' })).toBeVisible();
    await expect(page.locator('[data-toast-id]')).toHaveCount(0);
    await page.keyboard.press('Escape');

    await latest
      .getByRole('button', { name: /^Save / })
      .nth(3)
      .click();
    await expect(page.locator('[data-toast-id]')).toHaveCount(1);
    await latest
      .getByRole('button', { name: /view details/ })
      .first()
      .click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.locator('[data-toast-id]')).toHaveCount(0);
  });

  test('a budget with a thousands separator is accepted', async ({ page }) => {
    await page.goto('/find-a-car');
    const budget = page.getByRole('textbox', { name: /Maximum budget/ });
    await budget.fill('15,000');
    await page.getByRole('button', { name: 'Send sourcing request' }).click();
    await expect(page.getByRole('heading', { name: 'There is a problem' })).toBeVisible();
    await expect(budget).toHaveAccessibleDescription('');
    await budget.fill('15.5');
    await expect(budget).toHaveAccessibleDescription(/Enter the budget as a whole number/);
  });
});
