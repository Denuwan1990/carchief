import { expect, test } from './fixtures';

/**
 * A visitor can double the text size in the browser settings (WCAG 1.4.4).
 * Text grows then, and the page must still fit a phone without sideways scrolling.
 *
 * Chromium and Firefox start with a default font of 32 px, the same as that
 * setting: `rem` and the `em` of media queries both follow it. WebKit has no
 * such option here, so its root element gets the size and media queries do not
 * follow. None of this is browser zoom or a text setting of the system.
 *
 * Known limit: at 320 px the header row is too wide from a default font of 24 px (docs/accessibility.md).
 */
const FONT = 32;

test.use({
  launchOptions: [
    async ({ browserName }, use) => {
      if (browserName === 'chromium') await use({ args: [`--blink-settings=defaultFontSize=${FONT}`] });
      else if (browserName === 'firefox')
        await use({
          firefoxUserPrefs: { 'font.size.variable.x-western': FONT, 'font.size.variable.ar': FONT },
        });
      else await use({});
    },
    { scope: 'worker' },
  ],
});

test.beforeEach(() => {
  test.skip(test.info().project.name === 'chromium-phone', 'the width is set for the file');
});

const PAGES = ['/', '/?browse=all', '/quote?stock=STK165047', '/find-a-car', '/guides/shipping'];

test.use({ viewport: { width: 390, height: 844 } });

for (const language of ['en', 'fr', 'ar'] as const) {
  test(`${language} at 390 px: twice the text size fits the screen`, async ({ page, browserName }) => {
    await page.goto('/');
    if (language !== 'en') {
      await page.getByRole('contentinfo').getByRole('combobox').first().selectOption(language);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
    }
    for (const url of PAGES) {
      await page.goto(url);
      if (browserName === 'webkit') {
        await page.evaluate((size) => {
          document.documentElement.style.fontSize = `${String(size)}px`;
        }, FONT);
      }
      await expect(page.locator('main h1')).toBeVisible();
      if (url.startsWith('/quote')) await expect(page.locator('main')).toContainText('STK165047');
      // Without this the test would pass with ordinary text.
      expect(
        await page.evaluate(() => Number.parseFloat(getComputedStyle(document.documentElement).fontSize)),
      ).toBe(FONT);
      const { overflow, cut } = await page.evaluate(() => {
        const screen = document.documentElement.clientWidth;
        const text = 'main :is(h1, h2, h3, p, a, button, label, dt, dd)';
        return {
          overflow: document.documentElement.scrollWidth - screen,
          // Text that leaves the screen where nothing scrolls to it.
          cut: [...document.querySelectorAll<HTMLElement>(text)]
            .filter((element) => {
              const box = element.getBoundingClientRect();
              if (box.width <= 1 || box.height <= 1 || !element.checkVisibility()) return false;
              return box.left < -1 || box.right > screen + 1;
            })
            .map((element) => element.innerText.slice(0, 40)),
        };
      });
      expect.soft(overflow, `sideways scroll on ${url}`).toBeLessThanOrEqual(0);
      expect.soft(cut, `text outside the screen on ${url}`).toEqual([]);
    }
  });
}
