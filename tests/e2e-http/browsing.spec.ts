import type { Page } from '@playwright/test';

import { expect, test } from '../e2e/fixtures';
import { expectNoAxeViolations, expectNoSidewaysScroll, serviceIs } from './service';

/** Browsing when the vehicles come from a service, which can be slow, fail or answer nonsense. */

test('vehicles and their photographs come from the service, and the page never sends a test header', async ({
  page,
}) => {
  const calls: { path: string; headers: Record<string, string> }[] = [];
  page.on('request', (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.startsWith('/api/')) calls.push({ path: pathname, headers: request.headers() });
  });
  await page.goto('/');
  const photo = page
    .getByRole('region', { name: 'Latest arrivals' })
    .getByRole('article')
    .first()
    .locator('img');
  await photo.scrollIntoViewIfNeeded();
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  expect(await photo.evaluate((img: HTMLImageElement) => new URL(img.currentSrc).pathname)).toMatch(
    /^\/api\/v1\/media\//,
  );
  expect(calls.map(({ path }) => path)).toEqual(
    expect.arrayContaining(['/api/v1/reference-data', '/api/v1/collections/latestArrivals']),
  );
  for (const { headers } of calls) expect(headers).not.toHaveProperty('x-mock-scenario');
});

test.describe('the start of the site', () => {
  test('a failure says so and keeps the focus on Try again until the site is there', async ({
    page,
    expectedFailures,
  }) => {
    expectedFailures.push('/api/v1/reference-data');
    await serviceIs(page, 'unavailable');
    await page.goto('/quote?stock=STK165047', { waitUntil: 'load' });
    await expect(page.getByRole('alert')).toContainText('We could not load the vehicle search');
    await expect(page).toHaveTitle(/We could not load the vehicle search/);
    await expectNoAxeViolations(page);

    const again = page.getByRole('button', { name: 'Try again' });
    await again.focus();
    const answered = page.waitForResponse(/reference-data/);
    await page.keyboard.press('Enter');
    await answered;
    await expect(again).toBeFocused();

    await serviceIs(page, null);
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1, name: 'Request a quote' })).toBeFocused();
    await expect(page.getByRole('region', { name: 'Vehicle' })).toContainText('STK165047');
  });

  test('a slow answer is announced', async ({ page }) => {
    await serviceIs(page, 'slow');
    await page.goto('/', { waitUntil: 'load' });
    await expect(page.getByRole('status')).toHaveText('Loading the vehicle search');
    await expectNoAxeViolations(page);
    await expect(page.locator('#main-content')).toBeVisible();
  });

  test('an answer outside the contract is a failure, never a broken page', async ({ page }) => {
    await serviceIs(page, 'invalid-response');
    await page.goto('/', { waitUntil: 'load' });
    await expect(page.getByRole('alert')).toContainText('We could not load the vehicle search');
  });
});

test('a link to a section opens at that section', async ({ page }) => {
  await page.goto('/#how-heading');
  await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);
  await expect(page.locator('#how-heading')).toBeInViewport();
});

test.describe('a link to a section, while the vehicles above it still load', () => {
  /** Not every browser moves the page with content that arrives above, and WebKit does it only most of the time. */
  const stopBrowserFromMovingThePage = (page: Page) =>
    page.addInitScript(() => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync('* { overflow-anchor: none !important; }');
      document.adoptedStyleSheets = [sheet];
    });

  /** Holds the vehicles back, so a test decides when each list grows. */
  async function holdVehicles(page: Page) {
    const waiting: (() => void)[] = [];
    await page.route('**/api/v1/collections/**', async (route) => {
      await new Promise<void>((resolve) => waiting.push(resolve));
      await route.continue();
    });
    const busy = page.locator('main [aria-busy="true"]');
    return {
      arrived: () => expect.poll(() => waiting.length).toBeGreaterThan(1),
      /** Lets the lists load one after the other, each on the page before the next. */
      release: async () => {
        for (let left = await busy.count(); left > 0; left = await busy.count()) {
          waiting.shift()?.();
          await expect.poll(() => busy.count()).toBeLessThan(left);
        }
      },
    };
  }
  const heading = (page: Page) => page.locator('#shipping-heading');
  const top = (page: Page) => heading(page).evaluate((element) => element.getBoundingClientRect().top);

  for (const { start, browser } of [
    { start: 'an address', browser: 'moves the page too' },
    { start: 'an address', browser: 'does not' },
    { start: 'a link on another page', browser: 'moves the page too' },
    { start: 'a link on another page', browser: 'does not' },
  ] as const) {
    test(`${start} keeps the section in place, when the browser ${browser}`, async ({ page }) => {
      if (browser === 'does not') await stopBrowserFromMovingThePage(page);
      const vehicles = await holdVehicles(page);
      if (start === 'an address') await page.goto('/#shipping-heading');
      else {
        await page.goto('/quote');
        // On a phone the link is in a closed group, which does not matter here.
        await page.getByRole('contentinfo').locator('a[href="/#shipping-heading"]').dispatchEvent('click');
      }
      await vehicles.arrived();
      await expect(heading(page)).toBeFocused();
      await expect(heading(page)).toBeInViewport({ ratio: 1 });
      const before = await top(page);
      await vehicles.release();
      await expect.poll(async () => Math.abs((await top(page)) - before)).toBeLessThanOrEqual(1);
      await expect(heading(page)).toBeFocused();
    });
  }

  test('stays when the browser goes to the section itself, at the end of the load', async ({ page }) => {
    await stopBrowserFromMovingThePage(page);
    const vehicles = await holdVehicles(page);
    const finishLoad: (() => void)[] = [];
    // The load of the page ends when its last picture is there.
    await page.route('**/late.svg', async (route) => {
      await new Promise<void>((resolve) => finishLoad.push(resolve));
      await route.fulfill({
        contentType: 'image/svg+xml',
        body: '<svg xmlns="http://www.w3.org/2000/svg"/>',
      });
    });
    await page.addInitScript(() => {
      new Image().src = '/late.svg';
    });
    await page.goto('/#shipping-heading', { waitUntil: 'commit' });
    await expect(heading(page)).toBeFocused();
    expect(await page.evaluate(() => document.readyState)).not.toBe('complete');
    await vehicles.arrived();
    expect(finishLoad).toHaveLength(1);
    finishLoad.forEach((finish) => {
      finish();
    });
    await page.waitForLoadState('load');
    await vehicles.release();
    await expect(heading(page)).toBeInViewport({ ratio: 1 });
  });

  test('leaves the page to a visitor who scrolls in the moment that vehicles arrive', async ({ page }) => {
    await stopBrowserFromMovingThePage(page);
    const vehicles = await holdVehicles(page);
    await page.goto('/#shipping-heading');
    await vehicles.arrived();
    await expect(heading(page)).toBeInViewport({ ratio: 1 });
    await page.evaluate(() => {
      const lists = document.querySelectorAll('main [aria-busy="true"]').length;
      const observer = new MutationObserver(() => {
        if (document.querySelectorAll('main [aria-busy="true"]').length === lists) return;
        observer.disconnect();
        document.body.dispatchEvent(new WheelEvent('wheel', { bubbles: true, deltaY: -100 }));
        window.scrollTo(0, 300);
      });
      observer.observe(document.body, { subtree: true, childList: true, attributes: true });
    });
    await vehicles.release();
    expect(await page.evaluate(() => window.scrollY)).toBe(300);
  });

  test('leaves the page where the visitor scrolls it', async ({ page }) => {
    await stopBrowserFromMovingThePage(page);
    const vehicles = await holdVehicles(page);
    await page.goto('/#shipping-heading');
    await vehicles.arrived();
    await expect(heading(page)).toBeInViewport({ ratio: 1 });
    await page.evaluate(async () => {
      const frame = () => new Promise((done) => requestAnimationFrame(done));
      await frame();
      window.scrollTo(0, 300);
      await frame();
      await frame();
    });
    await vehicles.release();
    expect(await page.evaluate(() => window.scrollY)).toBe(300);
  });

  test('gives way to the position that the visitor left, on Back', async ({ page }) => {
    await stopBrowserFromMovingThePage(page);
    await page.goto('/#shipping-heading');
    await expect(heading(page)).toBeFocused();
    await expect(page.locator('main [aria-busy="true"]')).toHaveCount(0);
    await page.evaluate(async () => {
      window.scrollTo(0, 500);
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    await page.getByRole('contentinfo').locator('a[href="/quote"]').first().dispatchEvent('click');
    await expect(page.getByRole('heading', { level: 1, name: 'Request a quote' })).toBeVisible();
    const vehicles = await holdVehicles(page);
    await page.goBack();
    await vehicles.arrived();
    await expect(heading(page)).toBeFocused();
    await vehicles.release();
    await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(500);
  });

  test('leaves the page alone once the visitor moves the focus', async ({ page }) => {
    await stopBrowserFromMovingThePage(page);
    const vehicles = await holdVehicles(page);
    await page.goto('/#shipping-heading');
    await vehicles.arrived();
    await expect(heading(page)).toBeInViewport({ ratio: 1 });
    const saved = page.getByRole('banner').getByRole('button', { name: /^Saved/ });
    await saved.evaluate((button) => {
      button.focus({ preventScroll: true });
    });
    const before = await page.evaluate(() => window.scrollY);
    await vehicles.release();
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
    await expect(saved).toBeFocused();
  });
});

test.describe('a search', () => {
  test('that takes long replaces the old vehicles and says that it is loading', async ({ page }) => {
    await page.goto('/?make=Toyota&yearFrom=2020');
    const results = page.getByRole('region', { name: 'Search results' });
    await expect(results.getByRole('article').first()).toBeVisible();
    await serviceIs(page, 'slow');
    await results.getByRole('button', { name: 'Remove filter Year: from 2020' }).click();
    await expect(results.getByText('Loading vehicles')).toBeAttached();
    await expect(results.getByRole('article')).toHaveCount(0);
    await expect(results.getByRole('article').first()).toBeVisible();
  });

  test('that fails keeps the search and recovers in place', async ({ page, expectedFailures }) => {
    expectedFailures.push('/api/v1/vehicles', '/api/v1/collections');
    await page.goto('/');
    await serviceIs(page, 'unavailable');
    const field = page.getByRole('combobox', { name: 'Stock ID, make or model' });
    await field.fill('toyota');
    await field.press('Enter');
    await expect(page).toHaveURL('/?q=toyota');
    const results = page.getByRole('region', { name: 'Search results' });
    await expect(results.getByRole('alert')).toContainText('We could not load the results');
    await expect(field).toHaveValue('toyota');
    await expectNoAxeViolations(page);

    await serviceIs(page, null);
    await results.getByRole('button', { name: 'Try again' }).focus();
    await page.keyboard.press('Enter');
    await expect(results.getByRole('article').first()).toBeVisible();
    await expect(results.getByRole('heading', { level: 2 })).toBeFocused();
    await expect(results.getByRole('alert')).toHaveCount(0);
  });

  test('for an unlisted stock ID offers a next step', async ({ page }) => {
    await page.goto('/?q=STK999999');
    const results = page.getByRole('region', { name: 'Search results' });
    await expect(results.getByText('No vehicles match your search')).toBeVisible();
    await expect(results.getByRole('link', { name: 'Find a car for me' })).toBeVisible();
  });
});

test('Back to a search that loads slowly keeps focus when the old result goes', async ({ page }) => {
  const results = page.locator('section[aria-labelledby="search-results-heading"]');
  await page.goto('/?make=Honda');
  await expect(results.getByRole('article').first()).toContainText('Honda');
  await page.locator('main a[href="/?make=Toyota"]').first().click();
  const title = results.getByRole('button', { name: /Toyota.*view details/ }).first();
  await title.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.route('**/api/v1/vehicles?**', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 900));
    await route.continue();
  });
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // The old result stays for a moment and takes the focus back. Then it goes.
  await expect(title).toHaveCount(0);
  await expect(page.locator('main')).toBeFocused();
  await expect(results.getByRole('article').first()).toContainText('Honda');
  await expect(page.locator('main')).toBeFocused();
});

test('a homepage collection that fails leaves the others and recovers alone', async ({
  page,
  expectedFailures,
}) => {
  expectedFailures.push('/api/v1/collections/premium');
  let isDown = true;
  await page.route('**/api/v1/collections/premium**', async (route) => {
    await (isDown ? route.fulfill({ status: 503, body: '' }) : route.continue());
  });
  await page.goto('/');
  const premium = page.getByRole('region', { name: 'Premium Collection' });
  await expect(premium.getByRole('alert')).toContainText('We could not load these vehicles');
  await expect(
    page.getByRole('region', { name: 'Latest arrivals' }).getByRole('article').first(),
  ).toBeVisible();
  isDown = false;
  await premium.getByRole('button', { name: 'Try again' }).focus();
  await page.keyboard.press('Enter');
  await expect(premium.getByRole('article').first()).toBeVisible();
  await expect(premium.getByRole('heading', { level: 2 })).toBeFocused();
});

test('a saved vehicle that cannot be loaded stays saved, and appears after a new try', async ({
  page,
  expectedFailures,
}) => {
  expectedFailures.push('/api/v1/');
  await page.goto('/guides/shipping');
  await page.evaluate(() => {
    sessionStorage.setItem('carchief.saved', JSON.stringify({ version: 1, stockIds: ['STK165047'] }));
  });
  await page.route('**/api/v1/vehicles/batch**', (route) => route.fulfill({ status: 503, body: '' }));
  await page.reload();
  await page
    .getByRole('banner')
    .getByRole('button', { name: /^Saved, 1 / })
    .click();
  const panel = page.getByRole('region', { name: 'Saved vehicles' });
  await expect(panel.getByText('Could not be loaded', { exact: true })).toBeVisible();
  await expect(panel).toContainText('STK165047');
  await expectNoAxeViolations(page);

  await page.unroute('**/api/v1/vehicles/batch**');
  await panel.getByRole('button', { name: 'Try again' }).click();
  await expect(panel.getByRole('button', { name: /Suzuki Swift.*STK165047, view details/ })).toBeVisible();
});

for (const width of [320, 1280] as const) {
  test(`in Arabic at ${String(width)} px a failed search fits, right to left`, async ({
    page,
    expectedFailures,
  }) => {
    test.skip(test.info().project.name === 'chromium-phone', 'the width is set in the test');
    expectedFailures.push('/api/v1/');
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.getByRole('combobox', { name: 'Language' }).selectOption('ar');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await serviceIs(page, 'unavailable');
    const field = page.getByRole('search').getByRole('combobox').first();
    await field.fill('toyota');
    await field.press('Enter');
    await expect(page.getByRole('main').getByRole('alert').first()).toBeVisible();
    await expectNoSidewaysScroll(page);
    await expectNoAxeViolations(page);
  });
}

test('a late correction of the address keeps the open drawer and what was chosen in it', async ({ page }) => {
  // Held until the drawer is in use, so the correction always comes after the choice.
  let answer: () => void = () => undefined;
  const chosen = new Promise<undefined>((resolve) => {
    answer = () => {
      resolve(undefined);
    };
  });
  await page.route('**/api/v1/vehicles?**', async (route) => {
    await chosen;
    await route.continue();
  });
  await page.goto('/?make=Toyota&page=99');
  await page.getByRole('search').getByRole('button', { name: 'More filters' }).click();
  const drawer = page.getByRole('dialog', { name: 'More filters' });
  const choice = drawer.getByRole('checkbox').first();
  await choice.check();
  await expect(page).toHaveURL('/?make=Toyota&page=99');
  answer();
  await expect(page).toHaveURL('/?make=Toyota');
  // A drawer that closes stays visible while it slides out: wait longer than that.
  await page.waitForTimeout(800);
  await expect(drawer).toBeVisible();
  await expect(choice).toBeChecked();
});
