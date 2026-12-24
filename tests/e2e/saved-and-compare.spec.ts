import AxeBuilder from '@axe-core/playwright';
import type { Locator, Page } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * The step after deciding: from the saved list and from the comparison the
 * visitor reaches the quote of that vehicle in at most two actions, and focus
 * never falls back to the start of the page.
 */

const SWIFT = 'STK165047';
const RESERVED = 'CCD-104312';
const LONGEST = 'CCD-104610';
const LANGUAGES = ['en', 'fr', 'ar'] as const;

/** Opens the page with saved and compared vehicles already chosen in this tab. */
async function openWith(
  page: Page,
  { saved = [], compared = [], url = '/' }: { saved?: string[]; compared?: string[]; url?: string },
) {
  await page.goto(url);
  await page.evaluate(
    ([savedIds, comparedIds]) => {
      sessionStorage.setItem('carchief.saved', JSON.stringify({ version: 1, stockIds: savedIds }));
      sessionStorage.setItem('carchief.compare', JSON.stringify({ version: 1, stockIds: comparedIds }));
    },
    [saved, compared],
  );
  await page.reload();
  // A wrong storage format would leave both lists empty and hide what the test is about.
  if (saved.length > 0) {
    await expect(savedTrigger(page)).toHaveAccessibleName(new RegExp(`, ${String(saved.length)} `));
  }
  if (compared.length > 0) await expect(page.locator('#compare-tray')).toBeVisible();
}

const savedTrigger = (page: Page) => page.getByRole('banner').getByRole('button', { name: /^Saved/ });
const savedPanel = (page: Page) => page.getByRole('region', { name: 'Saved vehicles' });
const comparison = (page: Page) => page.getByRole('dialog', { name: 'Compare vehicles' });
const openComparison = (page: Page) =>
  page
    .locator('#compare-tray')
    .getByRole('button')
    .filter({ hasText: /Compare now|Comparer maintenant|قارن الآن/ })
    .click();

/** Waits until the dialog has taken focus, as a visitor does before pressing the next key. */
async function expectFocusInside(dialog: Locator) {
  await expect.poll(() => dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
}

async function pageOverflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

async function scan(page: Page) {
  await page.evaluate(() =>
    Promise.allSettled(document.getAnimations().map((animation) => animation.finished)),
  );
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  return violations.map((violation) => violation.id);
}

test.describe('saved vehicles', () => {
  test('mouse: title, then quote, with everything closed on the new page', async ({ page }) => {
    await openWith(page, { saved: [SWIFT, RESERVED] });
    await savedTrigger(page).click();
    await savedPanel(page)
      .getByRole('button', { name: /STK165047, view details/ })
      .click();
    const preview = page.getByRole('dialog', { name: /Suzuki Swift/ });
    await expect(preview).toBeVisible();
    await preview.getByRole('link', { name: /^Request a quote for .*STK165047/ }).click();
    await expect(page).toHaveURL('/quote?stock=STK165047');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(savedPanel(page)).toBeHidden();
    await expect(page.locator('main')).toBeFocused();
    await expect(page.getByRole('region', { name: 'Vehicle' })).toContainText(SWIFT);
  });

  test('keyboard: Escape returns to the title in the open list, then to the trigger', async ({ page }) => {
    await openWith(page, { saved: [SWIFT] });
    await savedTrigger(page).focus();
    await page.keyboard.press('Enter');
    const title = savedPanel(page).getByRole('button', { name: /STK165047, view details/ });
    await title.focus();
    await page.keyboard.press('Enter');
    await expectFocusInside(page.getByRole('dialog'));
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(savedPanel(page)).toBeVisible();
    await expect(title).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(savedPanel(page)).toBeHidden();
    await expect(savedTrigger(page)).toBeFocused();
  });

  test('a mouse press on Close or beside the dialog also returns to the title', async ({ page }) => {
    await openWith(page, { saved: [SWIFT] });
    await page.setViewportSize({ width: 1440, height: 900 });
    await savedTrigger(page).click();
    const title = savedPanel(page).getByRole('button', { name: /STK165047, view details/ });
    for (const close of [
      () => page.getByRole('dialog').getByRole('button', { name: 'Close' }).click(),
      () => page.mouse.click(20, 450),
    ]) {
      await title.click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await close();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(title).toBeFocused();
    }
  });

  test('a reserved vehicle leads to a similar car, never to its own quote', async ({ page }) => {
    await openWith(page, { saved: [RESERVED] });
    await savedTrigger(page).click();
    await savedPanel(page)
      .getByRole('button', { name: /CCD-104312, view details/ })
      .click();
    const preview = page.getByRole('dialog');
    await expect(preview.getByRole('link', { name: /^Request a quote for/ })).toHaveCount(0);
    await preview.getByRole('link', { name: 'Find a similar car' }).click();
    await expect(page).toHaveURL('/find-a-car?make=Nissan&model=X-Trail&body=suv');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('works from another page and survives Back', async ({ page }) => {
    await openWith(page, { saved: [SWIFT], url: '/guides/shipping' });
    await savedTrigger(page).click();
    await savedPanel(page)
      .getByRole('button', { name: /STK165047, view details/ })
      .click();
    await page
      .getByRole('dialog')
      .getByRole('link', { name: /^Request a quote for/ })
      .click();
    await expect(page).toHaveURL('/quote?stock=STK165047');
    await expect(page.locator('main')).toBeFocused();
    await page.goBack();
    await expect(page).toHaveURL('/guides/shipping');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});

test.describe('removing a saved vehicle keeps focus in the list', () => {
  for (const width of [390, 1440]) {
    test(`at ${String(width)} px: next title, previous title, then the title of the list`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 844 });
      await openWith(page, { saved: [SWIFT, RESERVED, LONGEST] });
      await savedTrigger(page).focus();
      await page.keyboard.press('Enter');
      const title = (stockId: string) =>
        savedPanel(page).getByRole('button', { name: new RegExp(`${stockId}, view details`) });
      const remove = async (stockId: string) => {
        await savedPanel(page)
          .getByRole('button', { name: new RegExp(`^Remove .*${stockId}`) })
          .focus();
        await page.keyboard.press('Enter');
        await expect(savedPanel(page).getByText(stockId)).toHaveCount(0);
      };
      await expect(title(LONGEST)).toBeVisible();
      await remove(RESERVED);
      await expect(title(LONGEST)).toBeFocused();
      await remove(LONGEST);
      await expect(title(SWIFT)).toBeFocused();
      await remove(SWIFT);
      await expect(savedPanel(page).getByText('Saved vehicles', { exact: true })).toBeFocused();
      await expect(savedPanel(page)).toBeVisible();
    });
  }
});

test.describe('the saved list on a phone', () => {
  for (const language of LANGUAGES) {
    test(`${language}: is not cut at the edge of the screen`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await openWith(page, { saved: [LONGEST, SWIFT] });
      if (language !== 'en') {
        await page.getByRole('contentinfo').getByRole('combobox').first().selectOption(language);
        await expect(page.locator('html')).toHaveAttribute('lang', language);
      }
      await page
        .getByRole('banner')
        .getByRole('button', { name: /2|مركبتان/ })
        .first()
        .click();
      const panel = page.getByRole('banner').getByRole('region').filter({ hasText: LONGEST });
      for (const width of [320, 390, 600]) {
        await page.setViewportSize({ width, height: 640 });
        // Horizontal scroll cannot show this: a panel may leave the screen on the side that never scrolls.
        const box = (await panel.boundingBox())!;
        expect(box.x).toBeGreaterThan(0);
        expect(box.x + box.width).toBeLessThan(width);
      }
    });
  }
});

test.describe('comparison', () => {
  test('one action reaches the quote of the right vehicle', async ({ page }) => {
    await openWith(page, { compared: ['CCD-104501', 'CCD-104502'] });
    await openComparison(page);
    // Two vehicles with the same name: only the stock ID tells them apart.
    await comparison(page)
      .getByRole('link', { name: /^Request a quote for .*CCD-104502/ })
      .click();
    await expect(page).toHaveURL('/quote?stock=CCD-104502');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('main')).toBeFocused();
    await expect(page.locator('#compare-tray')).toBeVisible();
  });

  test('a reserved vehicle offers a similar car, by keyboard', async ({ page }) => {
    await openWith(page, { compared: [SWIFT, RESERVED] });
    await openComparison(page);
    await expect(comparison(page).getByRole('link', { name: /^Request a quote for/ })).toHaveCount(1);
    await comparison(page)
      .getByRole('link', { name: /^Find a similar car.*CCD-104312/ })
      .focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL('/find-a-car?make=Nissan&model=X-Trail&body=suv');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });

  test('a preview over the comparison closes back to its title, one Escape at a time', async ({ page }) => {
    await openWith(page, { compared: [SWIFT, RESERVED] });
    await openComparison(page);
    const title = comparison(page).getByRole('button', { name: /STK165047, view details/ });
    await title.click();
    const preview = page.getByRole('dialog', { name: /Suzuki Swift/ });
    await expectFocusInside(preview);
    // Focus stays inside the dialog on top.
    for (let step = 0; step < 12; step += 1) {
      await page.keyboard.press('Tab');
      expect(await preview.evaluate((dialog) => dialog.contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(preview).toHaveCount(0);
    await expect(comparison(page)).toBeVisible();
    await expect(title).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Compare now' })).toBeFocused();
  });

  test('the quote link in a preview over the comparison closes both', async ({ page }) => {
    await openWith(page, { compared: [SWIFT] });
    await openComparison(page);
    await comparison(page)
      .getByRole('button', { name: /STK165047, view details/ })
      .click();
    await page
      .getByRole('dialog', { name: /Suzuki Swift/ })
      .getByRole('link', { name: /^Request a quote for/ })
      .click();
    await expect(page).toHaveURL('/quote?stock=STK165047');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('main')).toBeFocused();
  });

  for (const url of ['/', '/?browse=all', '/quote'] as const) {
    test(`emptied and closed on ${url}, focus lands on a visible control`, async ({ page }) => {
      await openWith(page, { compared: [SWIFT, RESERVED], url });
      await openComparison(page);
      const remove = comparison(page).getByRole('button', { name: /^Remove/ });
      for (const left of [1, 0]) {
        await remove.first().focus();
        await page.keyboard.press('Enter');
        await expect(remove).toHaveCount(left);
        await expectFocusInside(comparison(page));
      }
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      const undo = page.getByRole('button', { name: 'Undo, restore the comparison' });
      await expect(undo).toBeFocused();
      await expect(undo).toBeInViewport();
      await page.keyboard.press('Enter');
      await expect(page.locator('#compare-tray')).toContainText('2 of 3 selected');
      await expect(page.locator('#compare-tray')).toBeFocused();
    });
  }

  test('emptied and left with browser Back, focus lands on Undo', async ({ page }) => {
    await openWith(page, { compared: [SWIFT, RESERVED] });
    await page.getByRole('link', { name: /^All makes/ }).click();
    await expect(page).toHaveURL('/?browse=all');
    await openComparison(page);
    const remove = comparison(page).getByRole('button', { name: /^Remove/ });
    for (const left of [1, 0]) {
      await remove.first().click();
      await expect(remove).toHaveCount(left);
    }
    await page.goBack();
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Undo, restore the comparison' })).toBeFocused();
  });
});

test.describe('on a 320 px screen', () => {
  test.beforeEach(() => {
    test.skip(test.info().project.name === 'chromium-phone', 'the width is set per test');
  });

  for (const language of LANGUAGES) {
    test(`${language}: no sideways page scroll and no axe violation`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 640 });
      await openWith(page, {
        saved: [LONGEST, RESERVED, SWIFT],
        compared: [LONGEST, RESERVED, SWIFT],
      });
      if (language !== 'en') {
        await page.getByRole('contentinfo').getByRole('combobox').first().selectOption(language);
        await expect(page.locator('html')).toHaveAttribute('lang', language);
      }
      await page.getByRole('banner').getByRole('button', { name: /3/ }).first().click();
      await expect(page.getByText(LONGEST).first()).toBeVisible();
      expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
      expect(await scan(page)).toEqual([]);
      await page.keyboard.press('Escape');

      await openComparison(page);
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByRole('link')).toHaveCount(3);
      expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
      expect(await scan(page)).toEqual([]);
    });
  }
});
