import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

/**
 * A visitor can enlarge the text in the browser settings (WCAG 1.4.4). Text
 * grows then, and the page must still fit a phone without sideways scrolling.
 *
 * Chromium and Firefox start with the larger default font, the same as that
 * setting: `rem` and the `em` of media queries both follow it. WebKit has no
 * such option here, so its root element gets the size and media queries do not
 * follow. None of this is browser zoom or a text setting of the system.
 */
const PAGES = [
  '/',
  '/?browse=all',
  '/quote?stock=STK165047',
  '/find-a-car',
  '/guides/shipping',
  '/info/privacy',
];
const WIDTHS = [320, 360, 390] as const;
const LANGUAGES = ['en', 'fr', 'ar'] as const;

async function chooseLanguage(page: Page, language: (typeof LANGUAGES)[number]) {
  await page.goto('/');
  if (language === 'en') return;
  await page.getByRole('contentinfo').getByRole('combobox').first().selectOption(language);
  await expect(page.locator('html')).toHaveAttribute('lang', language);
}

async function openPage(page: Page, url: string, font: number) {
  await page.goto(url);
  await expect(page.locator('main h1')).toBeVisible();
  // The homepage and its searches load their cards after the page.
  if (/^\/(\?|$)/.test(url)) await expect(page.locator('main article').first()).toBeVisible();
  // Without this the test would pass with ordinary text.
  expect(
    await page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).fontSize)),
  ).toBe(font);
}

/** Sideways scroll of the page or a dialog in px, and text or fields that leave the screen. */
function outsideTheScreen() {
  const screen = document.documentElement.clientWidth;
  const content =
    ':is(header, main, footer, [role=dialog]) :is(h1, h2, h3, p, a, button, label, legend, input, select, textarea, dt, dd)';
  return {
    overflow: Math.max(
      document.documentElement.scrollWidth - screen,
      ...[...document.querySelectorAll('[role=dialog], [role=dialog] *')]
        .filter((element) => getComputedStyle(element).overflowY === 'auto')
        .map((element) => element.scrollWidth - element.clientWidth),
    ),
    cut: [...document.querySelectorAll<HTMLElement>(content)]
      .filter((element) => {
        const box = element.getBoundingClientRect();
        if (box.width <= 1 || box.height <= 1 || !element.checkVisibility()) return false;
        return box.left < -1 || box.right > screen + 1;
      })
      .map((element) => `${element.tagName} ${element.innerText.slice(0, 40)}`),
  };
}

/** Waits until a menu or a dialog has come to rest: on its way in it is outside the screen. */
const expectFits = (page: Page, where: string) =>
  expect
    .configure({ soft: true })
    .poll(() => page.evaluate(outsideTheScreen), where)
    .toEqual({ overflow: 0, cut: [] });

/** Header controls that have no name, are smaller than 44 px, or lie under something else. */
function unusableHeaderControls() {
  const controls = [...document.querySelectorAll<HTMLElement>('header :is(button, a)')].filter((control) =>
    control.checkVisibility(),
  );
  const problems = controls.flatMap((control) => {
    const name = control.getAttribute('aria-label') ?? control.innerText.trim();
    const { left, top, width, height } = control.getBoundingClientRect();
    const hit = document.elementFromPoint(left + width / 2, top + height / 2);
    // The wordmark is a line of text, not a button: 24 px is its limit (WCAG 2.5.8).
    const least = control.innerText.trim() === 'CarChief' ? 24 : 44;
    return [
      ...(name === '' ? [`no name: ${control.outerHTML.slice(0, 80)}`] : []),
      ...(width < least || height < least ? [`${name}: ${width.toFixed(0)} by ${height.toFixed(0)} px`] : []),
      ...(hit !== null && control.contains(hit) ? [] : [`${name}: covered or outside the screen`]),
    ];
  });
  // Home, Search, Saved, Menu and the destination.
  return controls.length < 5 ? [...problems, `only ${String(controls.length)} controls`] : problems;
}

/** The tests of one font size. A worker has one font size, so each size has its own file. */
export function testLargerText(font: number) {
  test.use({
    launchOptions: [
      async ({ browserName }, use) => {
        if (browserName === 'chromium') {
          await use({ args: [`--blink-settings=defaultFontSize=${String(font)}`] });
        } else if (browserName === 'firefox') {
          await use({
            firefoxUserPrefs: { 'font.size.variable.x-western': font, 'font.size.variable.ar': font },
          });
        } else await use({});
      },
      { scope: 'worker' },
    ],
  });

  test.beforeEach(async ({ page, browserName }) => {
    test.skip(test.info().project.name === 'chromium-phone', 'the widths are set per test');
    if (browserName !== 'webkit') return;
    await page.addInitScript((size) => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(`:root { font-size: ${String(size)}px !important; }`);
      document.adoptedStyleSheets = [sheet];
    }, font);
  });

  for (const width of WIDTHS) {
    for (const language of LANGUAGES) {
      test(`${language} at ${String(width)} px: a ${String(font)} px font fits the screen`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 844 });
        await chooseLanguage(page, language);
        for (const url of PAGES) {
          await openPage(page, url, font);
          if (url.startsWith('/quote')) await expect(page.locator('main')).toContainText('STK165047');
          await expectFits(page, url);
          expect.soft(await page.evaluate(unusableHeaderControls), `header on ${url}`).toEqual([]);
        }
      });

      test(`${language} at ${String(width)} px: header panels, menu and preview fit with a ${String(font)} px font`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 844 });
        await chooseLanguage(page, language);
        await openPage(page, '/', font);
        // Save is the first switch of a card, so the Saved panel has a row.
        await page.locator('main article button[aria-pressed]').first().click();
        const buttons = page.getByRole('banner').getByRole('button');
        await expect(buttons).toHaveCount(3);
        for (const index of [0, 1, 2]) {
          const button = buttons.nth(index);
          const name = (await button.getAttribute('aria-label')) ?? (await button.innerText());
          await button.click();
          await expect(page.locator('header [aria-expanded=true], [role=dialog]')).not.toHaveCount(0);
          await expectFits(page, `header button ${name}`);
          await page.keyboard.press('Escape');
          await expect(page.locator('header [aria-expanded=true], [role=dialog]')).toHaveCount(0);
        }

        await openPage(page, '/?q=STK165047', font);
        await page.locator('main article h3 button').first().click();
        await expect(page.getByRole('dialog')).toBeVisible();
        await expectFits(page, 'preview');
      });
    }
  }
}
