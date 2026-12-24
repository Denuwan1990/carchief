import { expect, test, type Page } from '@playwright/test';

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

/**
 * The phone menu fills the screen, and messages are drawn above it. A press on
 * a message must act on the message, never on the menu link under it.
 */
test.describe('messages and the phone menu', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  const menuButton = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Menu' });
  const menu = (page: Page) => page.getByRole('dialog', { name: 'Menu' });
  const toasts = (page: Page) => page.locator('[data-toast-id]');

  async function clearComparison(page: Page) {
    await page.goto('/?browse=all');
    await page
      .getByRole('main')
      .getByRole('button', { name: /^Compare / })
      .first()
      .click();
    await page
      .locator('#compare-tray')
      .getByRole('button', { name: /^Clear/ })
      .click();
    await expect(page.getByRole('button', { name: 'Undo, restore the comparison' })).toBeVisible();
  }

  test('a passing message is gone when the menu opens', async ({ page }) => {
    await page.goto('/?browse=all');
    const compare = page.getByRole('main').getByRole('button', { name: /^Compare / });
    await compare.nth(0).click();
    await compare.nth(1).click();
    await expect(toasts(page)).toHaveCount(1);
    await menuButton(page).click();
    await expect(menu(page)).toBeVisible();
    await expect(toasts(page)).toHaveCount(0);
  });

  test('a message with Undo stays and covers no menu link', async ({ page }) => {
    await clearComparison(page);
    await menuButton(page).click();
    await expect(menu(page)).toBeVisible();
    await expect(toasts(page)).toHaveCount(1);
    const last = menu(page).getByRole('link').last();
    await last.scrollIntoViewIfNeeded();
    const link = (await last.boundingBox())!;
    const message = (await toasts(page).boundingBox())!;
    expect(link.y + link.height).toBeLessThanOrEqual(message.y);
  });

  test('Undo in the open menu restores the comparison and opens no page', async ({ page }) => {
    await clearComparison(page);
    await menuButton(page).click();
    await expect(menu(page)).toBeVisible();
    // By position, as a finger does: a covered or inert control would pass the press on.
    const undo = (await page.getByText('Undo', { exact: true }).boundingBox())!;
    await page.mouse.click(undo.x + undo.width / 2, undo.y + undo.height / 2);
    await expect(page).toHaveURL('/?browse=all');
    await expect(menu(page)).toBeVisible();
    await expect(page.locator('#compare-tray')).toContainText('1 of 3 selected');
    await expect
      .poll(() => menu(page).evaluate((element) => element.contains(document.activeElement)))
      .toBe(true);
  });

  test('the X of a message in the open menu closes the message only', async ({ page }) => {
    await clearComparison(page);
    await menuButton(page).click();
    await expect(menu(page)).toBeVisible();
    const dismiss = (await toasts(page).locator('button').last().boundingBox())!;
    await page.mouse.click(dismiss.x + dismiss.width / 2, dismiss.y + dismiss.height / 2);
    await expect(toasts(page)).toHaveCount(0);
    await expect(page).toHaveURL('/?browse=all');
    await expect(menu(page)).toBeVisible();
  });
});

/**
 * A phone on its side has little height, and the compare tray takes more of it.
 * A message must not squeeze the dialog until its controls end up under the message.
 */
test.describe('messages and dialogs on a short screen', () => {
  test.skip(({ isMobile, viewport }) => isMobile || viewport?.width === 390, 'sets its own viewport');

  async function undoAboveTheTray(page: Page) {
    await page.goto('/?browse=all');
    const compare = page.getByRole('main').getByRole('button', { name: /^Compare / });
    const tray = page.locator('#compare-tray');
    await compare.nth(0).click();
    await tray.getByRole('button', { name: /^Clear/ }).click();
    await expect(page.getByRole('button', { name: 'Undo, restore the comparison' })).toBeVisible();
    await compare.nth(1).click();
    await expect(tray).toContainText('1 of 3 selected');
  }

  for (const [width, height] of [
    [667, 375],
    [844, 390],
    [568, 320],
  ] as const) {
    test(`${width}x${height}: every filter control can be pressed beside Undo`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await undoAboveTheTray(page);
      await page.getByRole('search').getByRole('button', { name: 'More filters' }).click();
      const drawer = page.getByRole('dialog', { name: 'More filters' });
      const show = drawer.getByRole('button', { name: /^Show \d+ vehicles/ });
      await expect(show).toBeVisible();
      for (const button of await drawer.getByRole('button').all()) {
        await button.scrollIntoViewIfNeeded();
        const onTop = await button.evaluate((element) => {
          const { x, y, width: w, height: h } = element.getBoundingClientRect();
          return element.contains(document.elementFromPoint(x + w / 2, y + h / 2));
        });
        expect(onTop, `${(await button.textContent()) ?? ''} is not covered`).toBe(true);
      }
      expect((await drawer.getByRole('region').boundingBox())!.height).toBeGreaterThanOrEqual(90);
      // By position, as a finger does: on a covered button the press would reach Undo.
      await show.scrollIntoViewIfNeeded();
      const box = (await show.boundingBox())!;
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      await expect(drawer).toBeHidden();
      await expect(page.locator('#compare-tray')).toContainText('1 of 3 selected');
    });
  }
});
