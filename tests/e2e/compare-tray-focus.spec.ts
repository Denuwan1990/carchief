import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * A keyboard user must never land on a control hidden behind the
 * fixed compare tray (WCAG 2.4.11 Focus Not Obscured). The tray registers
 * its height as a scroll inset, and focus moving under it is scrolled clear.
 *
 * The 640x400 viewport is a proxy for 1280x800 at 200% browser zoom: it gives
 * the same CSS viewport, but it is not real browser zoom.
 */
const VIEWPORTS = [
  { name: '320x568', width: 320, height: 568 },
  { name: '390x844', width: 390, height: 844 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '1280x800', width: 1280, height: 800 },
  { name: '640x400 (200% zoom proxy for 1280x800)', width: 640, height: 400 },
] as const;
const LANGUAGES = ['en', 'ar'] as const;
const COUNTS = [1, 2, 3] as const;
const STEPS = 30;

interface FocusCheck {
  readonly label: string;
  readonly top: number;
  readonly bottom: number;
  readonly trayTop: number;
}

async function compareVehicles(page: Page, count: number) {
  const buttons = page
    .locator('#latest-heading')
    .locator('xpath=ancestor::section[1]')
    .getByRole('button', {
      name: /^(Compare|مقارنة) /,
    });
  for (let index = 0; index < count; index += 1) {
    await buttons.nth(index).click();
  }
  await expect(page.locator('#compare-tray')).toBeVisible();
  // Dismiss the confirmation toasts so only the tray is fixed at the bottom.
  const dismiss = page.getByRole('region', { name: /Notifications|الإشعارات/ }).getByRole('button');
  while ((await dismiss.count()) > 0) await dismiss.first().click();
}

async function focusedAgainstTray(page: Page): Promise<FocusCheck | null> {
  return page.evaluate(() => {
    const element = document.activeElement;
    const tray = document.getElementById('compare-tray');
    if (!(element instanceof HTMLElement) || tray === null || tray.contains(element)) return null;
    if (element === document.body) return null;
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      label: `${element.tagName} ${element.getAttribute('aria-label') ?? element.textContent.trim().slice(0, 40)}`,
      top: rect.top,
      bottom: rect.bottom,
      trayTop: tray.getBoundingClientRect().top,
    };
  });
}

async function walk(page: Page, key: 'Tab' | 'Shift+Tab') {
  const failures: string[] = [];
  for (let step = 0; step < STEPS; step += 1) {
    await page.keyboard.press(key);
    const check = await focusedAgainstTray(page);
    if (check !== null && check.bottom > check.trayTop + 1) {
      failures.push(
        `${key} ${step}: ${check.label} bottom ${check.bottom.toFixed(0)} > tray ${check.trayTop.toFixed(0)}`,
      );
    }
  }
  return failures;
}

test.describe('compare tray never hides keyboard focus', () => {
  test.skip(
    ({ browserName }) => browserName !== 'chromium',
    'Matrix runs in Chromium; the other engines run the rest of the suite.',
  );

  for (const viewport of VIEWPORTS) {
    for (const language of LANGUAGES) {
      for (const count of COUNTS) {
        test(`${viewport.name}, ${language}, ${count} compared`, async ({ page }) => {
          await page.setViewportSize({ width: viewport.width, height: viewport.height });
          await page.goto('/');
          if (language === 'ar') {
            await page.getByRole('combobox', { name: 'Language' }).selectOption('ar');
            await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
          }
          await compareVehicles(page, count);

          // Forward from the first card of Latest arrivals through the collections.
          await page.locator('#latest-heading').focus();
          const forward = await walk(page, 'Tab');

          // Backward from How it works up through the cards.
          await page.locator('#how-heading').focus();
          const backward = await walk(page, 'Shift+Tab');

          // The end of the page: the last footer control and the controls before it.
          await page
            .getByRole('contentinfo')
            .getByRole('combobox', { name: /Currency|العملة/ })
            .focus();
          const last = await focusedAgainstTray(page);
          const end =
            last !== null && last.bottom > last.trayTop + 1
              ? [`end: ${last.label} bottom ${last.bottom.toFixed(0)} > tray ${last.trayTop.toFixed(0)}`]
              : [];
          const fromEnd = await walk(page, 'Shift+Tab');

          expect([...forward, ...backward, ...end, ...fromEnd]).toEqual([]);
        });
      }
    }
  }
});
