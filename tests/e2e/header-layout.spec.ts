import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

const LANGUAGES = ['en', 'fr', 'ar'] as const;
const WIDTHS = [320, 390, 768, 1024, 1280] as const;

/**
 * Visible header controls squeezed into a narrow, tall box: the "letters
 * stacked vertically" failure. A full-width control whose label wraps onto
 * a second line is allowed.
 */
function tallHeaderControls() {
  const header = document.querySelector('header');
  if (header === null) return ['no header'];
  return [...header.querySelectorAll<HTMLElement>('button, a')]
    .filter((control) => {
      const box = control.getBoundingClientRect();
      return box.width > 0 && box.width < 144 && box.height > 52;
    })
    .map(
      (control) =>
        `${control.innerText.trim().slice(0, 24)} (${String(Math.round(control.getBoundingClientRect().height))}px)`,
    );
}

test.describe('header and page layout in every interface language', () => {
  for (const language of LANGUAGES) {
    for (const width of WIDTHS) {
      test(`${language} at ${String(width)} px: no horizontal scrolling and one-line header controls`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto('/');
        if (language !== 'en') {
          await page.getByRole('combobox', { name: 'Language' }).selectOption(language);
          await expect(page.locator('html')).toHaveAttribute('lang', language);
        }
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
        expect(await page.evaluate(tallHeaderControls)).toEqual([]);
      });
    }
  }

  test('shows Saved and Help with visible text on a tablet', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    const header = page.getByRole('banner');
    await expect(header.getByRole('button', { name: 'Saved', exact: true }).getByText('Saved')).toBeVisible();
    await expect(header.getByRole('button', { name: 'Help' }).getByText('Help')).toBeVisible();
  });
});

test.describe('Compare in the menu', () => {
  const tray = (page: Page) => page.locator('#compare-tray');

  async function openMenu(page: Page) {
    await page.getByRole('banner').getByRole('button', { name: 'Menu' }).click();
    const menu = page.getByRole('dialog', { name: 'Menu' });
    await expect(menu).toBeVisible();
    return menu;
  }

  for (const width of [390, 1024]) {
    test(`${String(width)} px: shows the count and moves focus to the tray`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/?browse=all');
      const compare = page.getByRole('main').getByRole('button', { name: /^Compare / });
      await compare.nth(0).click();
      await compare.nth(1).click();
      const menu = await openMenu(page);
      const entry = menu.getByRole('button', { name: 'Compare, 2 selected' });
      await entry.focus();
      await page.keyboard.press('Enter');
      await expect(menu).toBeHidden();
      await expect(tray(page)).toBeFocused();
      // The menu gives focus back to its button when it goes: the tray must keep it.
      await page.waitForTimeout(400);
      await expect(tray(page)).toBeFocused();
    });
  }

  test('explains what to do when nothing is compared', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const menu = await openMenu(page);
    await menu.getByRole('button', { name: 'Compare', exact: true }).click();
    await expect(menu).toBeHidden();
    await expect(page.locator('[data-toast-id]')).toContainText('Nothing to compare yet');
    await expect(page.getByRole('banner').getByRole('button', { name: 'Menu' })).toBeFocused();
  });

  test('closing the menu another way leaves focus on its button', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/?browse=all');
    await page
      .getByRole('main')
      .getByRole('button', { name: /^Compare / })
      .first()
      .click();
    await openMenu(page);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('banner').getByRole('button', { name: 'Menu' })).toBeFocused();
  });

  test('Back while the menu closes wins over Compare', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/?browse=all');
    await page
      .getByRole('main')
      .getByRole('button', { name: /^Compare / })
      .first()
      .click();
    const menu = await openMenu(page);
    await menu.getByRole('link', { name: 'Request a quote' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Request a quote' })).toBeVisible();
    await openMenu(page);
    await menu.getByRole('button', { name: 'Compare, 1 selected' }).evaluate((entry: HTMLElement) => {
      entry.click();
      history.back();
    });
    await expect(menu).toBeHidden();
    await expect(page).toHaveURL(/browse=all/);
    await page.waitForTimeout(600);
    await expect(tray(page)).not.toBeFocused();
  });

  test('a menu opened again forgets the earlier Compare', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/?browse=all');
    await page
      .getByRole('main')
      .getByRole('button', { name: /^Compare / })
      .first()
      .click();
    const menu = await openMenu(page);
    await menu.getByRole('button', { name: 'Compare, 1 selected' }).evaluate(async (entry: HTMLElement) => {
      entry.click();
      await new Promise((resolve) => setTimeout(resolve, 60));
      document.querySelector<HTMLElement>('header button:has(svg.lucide-menu)')?.click();
    });
    await page.waitForTimeout(600);
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await page.waitForTimeout(400);
    await expect(page.getByRole('banner').getByRole('button', { name: 'Menu' })).toBeFocused();
  });
});
