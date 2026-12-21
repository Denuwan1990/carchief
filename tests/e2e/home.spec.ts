import { expect, test } from './fixtures';

const SECTION_ORDER = [
  'Latest arrivals',
  "Can't find the car you're looking for?",
  'Explore vehicles',
  'Premium Collection',
  'Recommended vehicles',
  'How it works',
  'From Japan to your port',
  'Why choose CarChief',
  'About CarChief',
];

test.describe('homepage', () => {
  test('keeps the approved section order and the search before the collections', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('search', { name: 'Search vehicles' })).toBeVisible();
    const headings = await page.getByRole('main').getByRole('heading', { level: 2 }).allTextContents();
    expect(headings).toEqual(SECTION_ORDER);
  });

  test('pauses the hero and announcement rotation on request (WCAG 2.2.2)', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Pause slideshow' }).click();
    await expect(page.getByRole('button', { name: 'Play slideshow' })).toBeVisible();
    await page.getByRole('button', { name: 'Pause announcements' }).click();
    await expect(page.getByRole('button', { name: 'Play announcements' })).toBeVisible();
  });

  test('does not rotate under reduced motion', async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Play slideshow' })).toBeVisible();
    await context.close();
  });

  test('sets the shared destination from the shipping section and reflects it on cards', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('radio', { name: /Hambantota/ }).check();
    await expect(page.getByText('Shipping information and quotes now use Hambantota.')).toBeVisible();
    await expect(
      page.getByText('Shipping to Hambantota: ask in your quote (demonstration)').first(),
    ).toBeVisible();
  });

  test('explains an empty comparison from the header', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.getByRole('banner').getByRole('button', { name: 'Compare' }).click();
    await expect(page.getByRole('region', { name: 'Notifications' })).toContainText('Nothing to compare yet');
  });

  test('every link on the homepage goes somewhere in the app', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page
      .locator('a[href]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
    for (const href of hrefs) {
      expect(href, `link ${href}`).toMatch(/^(\/|#)/);
      expect(href).not.toBe('#');
    }
  });

  test('keeps saved and compared vehicles after a reload in the same tab, never in the URL', async ({
    page,
  }) => {
    await page.goto('/');
    const latest = page.getByRole('region', { name: 'Latest arrivals' });
    await latest
      .getByRole('button', { name: /^Compare / })
      .first()
      .click();
    await latest
      .getByRole('button', { name: /^Save / })
      .first()
      .click();
    await page.reload();
    const tray = page.getByRole('region', { name: 'Vehicle comparison' });
    await expect(tray.getByText('1 of 3 selected')).toBeVisible();
    await expect(page.getByRole('banner').getByRole('button', { name: 'Saved, 1 vehicle' })).toBeVisible();
    expect(page.url()).not.toMatch(/STK|CCD/);
    const stored = await page.evaluate(() => Object.values(sessionStorage).join(' '));
    expect(stored).not.toMatch(/Toyota|Honda|Nissan|Mazda|Suzuki|@/);
  });

  test('Clear all can be undone from the keyboard, and the restored comparison survives a reload', async ({
    page,
  }) => {
    await page.goto('/');
    const latest = page.getByRole('region', { name: 'Latest arrivals' });
    const compare = latest.getByRole('button', { name: /^Compare / });
    for (const index of [0, 1, 2]) await compare.nth(index).click();
    const tray = page.getByRole('region', { name: 'Vehicle comparison' });
    await tray.getByRole('button', { name: 'Clear all' }).click();
    await expect(tray).toHaveCount(0);
    const undo = page.getByRole('button', { name: 'Undo, restore the comparison' });
    await expect(undo).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(tray.getByText('3 of 3 selected', { exact: true })).toBeVisible();
    await expect(tray).toBeFocused();
    await expect(undo).toHaveCount(0);
    await page.reload();
    await expect(tray.getByText('3 of 3 selected', { exact: true })).toBeVisible();
  });

  test('phones show four vehicles first and reveal the rest without losing selections', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const latest = page.getByRole('region', { name: 'Latest arrivals' });
    await expect(latest.getByRole('article')).toHaveCount(4);
    await latest
      .getByRole('button', { name: /^Compare / })
      .first()
      .click();
    await latest.getByRole('button', { name: 'Show 2 more vehicles' }).click();
    await expect(latest.getByRole('article')).toHaveCount(6);
    await expect(latest.getByRole('article').nth(4).locator(':focus')).toHaveCount(1);
    await expect(latest.getByRole('button', { name: /^Compare / }).first()).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  test('toasts never hide the focused control on a phone (WCAG 2.4.11)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const latest = page.getByRole('region', { name: 'Latest arrivals' });
    await latest
      .getByRole('button', { name: /^Compare / })
      .first()
      .focus();
    const focusIsCovered = () =>
      page.evaluate(() => {
        const focused = document.activeElement?.getBoundingClientRect();
        if (focused === undefined) return true;
        const covers = [...document.querySelectorAll('[aria-label="Notifications"] li, #compare-tray')].map(
          (element) => element.getBoundingClientRect(),
        );
        return covers.some((cover) => cover.top < focused.bottom && cover.bottom > focused.top);
      });
    for (const key of [
      'Enter',
      'Tab',
      'Tab',
      'Tab',
      'Enter',
      'Tab',
      'Tab',
      'Tab',
      'Enter',
      'Tab',
      'Tab',
      'Tab',
    ]) {
      await page.keyboard.press(key);
      await expect.poll(focusIsCovered).toBe(false);
    }
  });
});
