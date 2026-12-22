import type { Locator, Page } from '@playwright/test';

import { expect, test } from './fixtures';

/** Opening vehicle details from a card: the title looks like an action, and the photo area opens it too. */

function firstCard(page: Page) {
  return page.getByRole('region', { name: 'Latest arrivals' }).getByRole('article').first();
}

test('the title looks like an action without hovering', async ({ page }) => {
  await page.goto('/');
  const title = firstCard(page).getByRole('button', { name: /view details/ });
  await expect(title).toHaveCSS('text-decoration-line', 'underline');
});

test('the photo area opens the details, and Save and Compare keep their own presses', async ({ page }) => {
  await page.goto('/');
  const card = firstCard(page);
  await card.scrollIntoViewIfNeeded();
  await card.getByRole('button', { name: /^Save / }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(card.getByRole('button', { name: /^Save / })).toHaveAttribute('aria-pressed', 'true');

  const box = await card.boundingBox();
  if (box === null) throw new Error('The card is not visible.');
  await page.mouse.click(box.x + box.width / 2, box.y + 100);
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(card.getByRole('button', { name: /view details/ })).toBeFocused();

  await card.getByRole('button', { name: /^Compare / }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('one keyboard stop opens the details', async ({ page }) => {
  await page.goto('/');
  const card = firstCard(page);
  await expect(card.getByRole('button')).toHaveCount(3);
});

test('a mouse press inside the page never moves the page', async ({ page }) => {
  await page.goto('/');
  const card = firstCard(page);
  await card.scrollIntoViewIfNeeded();
  await card.getByRole('button', { name: /^Save / }).click();
  const before = await page.evaluate(() => window.scrollY);
  const price = await card.getByText('USD 14,900').boundingBox();
  if (price === null) throw new Error('The price is not visible.');
  await page.mouse.click(price.x + 5, price.y + 5);
  await page.waitForTimeout(150);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

/** The year is drawn to the left of the make, as in every Latin name, also inside Arabic text. */
async function expectNameInOrder(container: Locator) {
  await expect(container).toContainText('2024 Suzuki Swift Hybrid MZ');
  const [year, make] = await container.evaluate((element) => {
    const texts = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    while (!texts.nextNode()?.textContent?.includes('2024 Suzuki'));
    const text = texts.currentNode;
    const start = text.textContent!.indexOf('2024 Suzuki');
    const left = (from: number, to: number) => {
      const range = document.createRange();
      range.setStart(text, start + from);
      range.setEnd(text, start + to);
      return range.getBoundingClientRect().left;
    };
    return [left(0, 4), left(5, 11)] as const;
  });
  expect(year).toBeLessThan(make);
}

test('the Arabic preview keeps the vehicle name in order and lines up each label with its value', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('combobox', { name: 'Language' }).selectOption('ar');
  await page
    .getByRole('button', { name: /STK165047/ })
    .filter({ hasText: 'Swift' })
    .first()
    .click();
  const dialog = page.getByRole('dialog');
  const heading = dialog.getByRole('heading', { level: 2 });
  await expect(heading).toHaveText('2024 Suzuki Swift Hybrid MZ');
  await expectNameInOrder(heading);

  const offsets = await dialog.locator('dl > div').evaluateAll((pairs) =>
    pairs.map((pair) => {
      const [term, value] = [...pair.children].map((child) => child.getBoundingClientRect().right);
      return Math.abs(term! - value!);
    }),
  );
  expect(offsets.length).toBeGreaterThan(5);
  expect(Math.max(...offsets)).toBeLessThan(1);
});

test('Arabic messages, the tray, the comparison and the saved list keep the vehicle name in order', async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name === 'chromium-phone', 'The tray lists its vehicles from tablet width.');
  await page.goto('/?q=STK165047');
  await page.getByRole('combobox', { name: 'Language' }).selectOption('ar');
  const card = page.locator('article').filter({ hasText: 'STK165047' }).first();
  await card.getByRole('button', { name: /مقارنة/ }).click();
  await expectNameInOrder(page.locator('[data-toast-id]').first());
  const tray = page.getByRole('region', { name: 'مقارنة المركبات' });
  await expectNameInOrder(tray.getByRole('listitem').first());
  await tray.getByRole('button', { name: 'قارن الآن' }).click();
  await expectNameInOrder(page.getByRole('dialog').getByRole('columnheader').first());
  await page.keyboard.press('Escape');
  await card.getByRole('button', { name: /حفظ/ }).click();
  await page
    .getByRole('banner')
    .getByRole('button', { name: /^المحفوظات/ })
    .click();
  await expectNameInOrder(page.getByRole('banner').getByRole('listitem').filter({ hasText: 'STK165047' }));
});
