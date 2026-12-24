import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * A keyboard user must never land on a control hidden behind the
 * fixed compare tray (WCAG 2.4.11 Focus Not Obscured). The tray registers
 * its height as a scroll inset, and focus moving under it is scrolled clear.
 *
 * In Chromium the control must be clear at the first reading after the key. The
 * other engines may scroll to it a moment later, so there it has GRACE frames.
 * In every engine it must then stay clear until it has come to rest.
 *
 * The 640x400 viewport is a proxy for 1280x800 at 200% browser zoom: it gives
 * the same CSS viewport, but it is not real browser zoom. WebKit here is the
 * engine that Playwright ships, not the Safari application.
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
/** Frames in which a control may still come clear of the tray, about a tenth of a second. */
const GRACE = 6;

interface FocusCheck {
  readonly label: string;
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

const isHidden = (check: FocusCheck) => check.bottom > check.trayTop + 1;

/** The focused control against the tray: where it rests, or where it was still hidden after its frames. Null in the tray, or without focus. */
async function focusedAgainstTray(page: Page, grace: number): Promise<FocusCheck | null> {
  return page.evaluate(async (allowed) => {
    const read = () => {
      const element = document.activeElement;
      const tray = document.getElementById('compare-tray');
      if (!(element instanceof HTMLElement) || tray === null || tray.contains(element)) return null;
      if (element === document.body) return null;
      const rect = element.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      return {
        label: `${element.tagName} ${element.getAttribute('aria-label') ?? element.textContent.trim().slice(0, 40)}`,
        bottom: rect.bottom,
        trayTop: tray.getBoundingClientRect().top,
      };
    };
    let last = read();
    // Two equal frames mean rest. The upper end only stops a page that never rests.
    for (let frame = 0, still = 0; frame < 120; frame += 1) {
      const hidden = last !== null && last.bottom > last.trayTop + 1;
      if (hidden ? frame >= allowed : still >= 2) return last;
      await new Promise(requestAnimationFrame);
      const now = read();
      still = now?.bottom === last?.bottom && now?.trayTop === last?.trayTop ? still + 1 : 0;
      last = now;
    }
    return last;
  }, grace);
}

/** Every control that the keyboard reached outside the tray, in three walks and at the end of the page. */
async function reachedControls(page: Page): Promise<FocusCheck[]> {
  const grace = page.context().browser()?.browserType().name() === 'chromium' ? 0 : GRACE;
  const reached: FocusCheck[] = [];
  const check = async (step: string) => {
    const found = await focusedAgainstTray(page, grace);
    if (found !== null) reached.push({ ...found, label: `${step}: ${found.label}` });
  };
  const walk = async (key: 'Tab' | 'Shift+Tab') => {
    for (let step = 0; step < STEPS; step += 1) {
      await page.keyboard.press(key);
      await check(`${key} ${String(step)}`);
    }
  };

  // Forward from the first card of Latest arrivals through the collections.
  await page.locator('#latest-heading').focus();
  await walk('Tab');

  // Backward from How it works up through the cards.
  await page.locator('#how-heading').focus();
  await walk('Shift+Tab');

  // The end of the page: the last footer control and the controls before it.
  await page
    .getByRole('contentinfo')
    .getByRole('combobox', { name: /Currency|العملة/ })
    .focus();
  await check('end');
  await walk('Shift+Tab');
  return reached;
}

test.describe('compare tray never hides keyboard focus', () => {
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
          const reached = await reachedControls(page);
          // Without this the test would pass in an engine whose Tab key reaches nothing.
          expect(reached.length).toBeGreaterThan(2 * STEPS);
          expect(reached.filter(isHidden)).toEqual([]);
        });
      }
    }
  }
});

for (const [name, late] of [
  ['that nothing scrolls clear', null],
  ['that comes clear only half a second later', 500],
] as const) {
  test(`a control ${name} is noticed`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    // The page without its protection: no scroll padding, and no focus event for the inset registry.
    await page.addInitScript((delay) => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(':root { scroll-padding: 0 !important; }');
      document.adoptedStyleSheets = [sheet];
      const block = (event: Event) => {
        event.stopImmediatePropagation();
        const control = event.target;
        if (delay === null || !(control instanceof HTMLElement)) return;
        setTimeout(() => {
          control.scrollIntoView({ block: 'center' });
        }, delay);
      };
      window.addEventListener('focusin', block, { capture: true });
    }, late);
    await page.goto('/');
    await compareVehicles(page, 2);
    const reached = await reachedControls(page);
    expect(reached.filter(isHidden).length).toBeGreaterThan(0);
  });
}
