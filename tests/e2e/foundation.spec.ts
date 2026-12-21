import { expect, test } from './fixtures';

test.describe('application shell', () => {
  test('starts with an accessible document structure', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle('Find vehicles from Japan | CarChief');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 1, name: 'Find vehicles from Japan' })).toBeAttached();
    await expect(page.getByRole('main')).toHaveCount(1);
    await expect(page.getByRole('banner')).toHaveCount(1);
    await expect(page.getByRole('contentinfo')).toHaveCount(1);
  });

  test('applies generated tokens and loads the self-hosted fonts', async ({ page }) => {
    await page.goto('/');
    const result = await page.evaluate(async () => {
      await document.fonts.ready;
      const root = getComputedStyle(document.documentElement);
      return {
        textColour: root.getPropertyValue('--cc-color-text-primary').trim(),
        bodyFont: root.fontFamily,
        inter: document.fonts.check('16px "Inter Variable"'),
        manrope: document.fonts.check('700 32px "Manrope Variable"'),
        loaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family),
      };
    });
    expect(result.textColour.toLowerCase()).toBe('#101828');
    expect(result.bodyFont).toContain('Inter Variable');
    expect(result.inter).toBe(true);
    expect(result.manrope).toBe(true);
    expect(result.loaded.some((family) => family.includes('Inter Variable'))).toBe(true);
  });

  test('offers a skip link as the first focus stop that moves focus to the main content', async ({
    page,
    browserName,
  }) => {
    // WebKit's default Tab setting skips links; Option+Tab is the keyboard path there.
    const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab';
    await page.goto('/');
    await page.keyboard.press(tab);
    const skip = page.getByRole('link', { name: 'Skip to main content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('main')).toBeFocused();
  });

  test('shows a not found page and returns home with focus on the main content', async ({ page }) => {
    await page.goto('/no-such-page');
    await expect(page).toHaveTitle('Page not found | CarChief');
    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
    await page.getByRole('link', { name: 'Go to the home page' }).click();
    await expect(page).toHaveURL('/');
    await expect(page).toHaveTitle('Find vehicles from Japan | CarChief');
    await expect(page.getByRole('main')).toBeFocused();
  });

  test('opens a labelled interim page instead of a dead end', async ({ page }) => {
    await page.goto('/info/request-quote');
    await expect(page.getByRole('heading', { level: 1, name: 'Request a quote' })).toBeVisible();
    await expect(page.getByText('Not available in this demonstration')).toBeVisible();
    await page.getByRole('link', { name: 'Back to the home page' }).click();
    await expect(page).toHaveURL('/');
  });

  test('switches to Arabic right to left and keeps the stock ID left to right', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('combobox', { name: 'Language' }).selectOption('ar');
    await expect(page.locator('html')).toHaveAttribute('lang', 'ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByRole('heading', { level: 1, name: 'اعثر على مركبات من اليابان' })).toBeAttached();
    await expect(page).toHaveTitle('اعثر على مركبات من اليابان | CarChief');
    const stock = page.getByText('STK165047', { exact: true }).first();
    await expect(stock).toHaveAttribute('dir', 'ltr');
    // The Arabic subset is requested only once Arabic text is rendered, so wait for it to finish loading.
    await expect
      .poll(() =>
        page.evaluate(() =>
          [...document.fonts].some((f) => f.family.includes('Noto Sans Arabic') && f.status === 'loaded'),
        ),
      )
      .toBe(true);
    const tracking = await page
      .getByRole('heading', { level: 2, name: 'أحدث الوصولات' })
      .evaluate((heading) => getComputedStyle(heading).letterSpacing);
    expect(['normal', '0px']).toContain(tracking);
  });

  test('announces the English fallback for languages without a catalogue', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('combobox', { name: 'Language' }).selectOption('de');
    await expect(page.getByRole('contentinfo').getByRole('status')).toHaveText(
      'Deutsch is not available yet. The site is shown in English.',
    );
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });

  for (const width of [320, 390]) {
    test(`reflows without horizontal scrolling at ${width} CSS pixels`, async ({ page }) => {
      await page.setViewportSize({ width, height: 640 });
      await page.goto('/');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});
