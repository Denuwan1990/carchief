import { expect, test } from './fixtures';

test.beforeEach(() => {
  test.skip(test.info().project.name === 'chromium-phone', 'the same browser as chromium');
});

const paths = [
  '/',
  '/?make=Toyota',
  '/?browse=all&page=2',
  '/quote?stock=STK165047',
  '/find-a-car',
  '/guides/shipping',
  '/info/terms',
  '/info/how-to-buy',
  '/does-not-exist',
];
const robotsTag = /<meta\s+name="robots"\s+content="([^"]*)"\s*\/?>/g;

test('the first HTML of every address says noindex, before any script runs', async ({ request }) => {
  for (const path of paths) {
    const html = await (await request.get(path)).text();
    expect(
      [...html.matchAll(robotsTag)].map((match) => match[1]),
      path,
    ).toEqual(['noindex']);
  }
});

test('the application never changes the directive or claims a search identity', async ({ page }) => {
  for (const path of paths) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeAttached();
    await expect(page.locator('meta[name="robots"]'), path).toHaveCount(1);
    await expect(page.locator('meta[name="robots"]'), path).toHaveAttribute('content', 'noindex');
    await expect(
      page.locator(
        'link[rel="canonical"], link[hreflang], script[type="application/ld+json"], meta[name="description"], meta[property^="og:"], meta[name^="twitter:"]',
      ),
      path,
    ).toHaveCount(0);
  }
});

test('robots.txt is a text file that lets a crawler read the directive', async ({ request }) => {
  const response = await request.get('/robots.txt');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toMatch(/^text\/plain/);
  const rules = (await response.text())
    .split('\n')
    .filter((line) => line.trim() !== '' && !line.startsWith('#'));
  expect(rules).toEqual(['User-agent: *', 'Disallow:']);
});

test('the icons are real files and the policy lets them load', async ({ page, request }) => {
  await page.goto('/');
  const icons = page.locator('link[rel="icon"]');
  const addresses = await icons.evaluateAll((links) => links.map((link) => link.getAttribute('href')));
  expect(addresses).toEqual(['/favicon.ico', '/favicon.svg']);
  for (const [path, type] of [
    ['/favicon.ico', /^image\/(?:x-icon|vnd\.microsoft\.icon)/],
    ['/favicon.svg', /^image\/svg\+xml/],
  ] as const) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(response.headers()['content-type'], path).toMatch(type);
    const width = await page.evaluate(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return image.naturalWidth;
    }, path);
    expect(width, path).toBeGreaterThan(0);
  }
});
