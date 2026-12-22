import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// The plain test, not the project fixture: one test here causes a violation on purpose.
import { expect, test } from '@playwright/test';

import { securityHeaders } from '../../security-headers';

const dist = fileURLToPath(new URL('../../dist', import.meta.url));

test.beforeEach(() => {
  test.skip(test.info().project.name === 'chromium-phone', 'the same browser as chromium');
});

test('every page is served with the documented headers', async ({ request }) => {
  expect(Object.keys(securityHeaders)).toContain('Content-Security-Policy');
  for (const path of ['/', '/quote?stock=STK165047', '/guides/shipping']) {
    const headers = (await request.get(path)).headers();
    for (const [name, value] of Object.entries(securityHeaders))
      expect(headers[name.toLowerCase()], `${name} on ${path}`).toBe(value);
  }
});

test('the policy stops an inline script that reached the page', async ({ page }) => {
  await page.addInitScript(() => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    document.addEventListener('securitypolicyviolation', (event) => seen.push(event.effectiveDirective));
  });
  await page.route('/', async (route) => {
    const response = await route.fetch();
    const body = (await response.text()).replace('<body>', '<body><script>window.planted = true</script>');
    expect(body).toContain('window.planted');
    await route.fulfill({ response, body });
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeAttached();
  const state = await page.evaluate(() => {
    const { planted, seen } = window as unknown as { planted?: boolean; seen: string[] };
    return { planted: planted === true, seen };
  });
  expect(state.planted).toBe(false);
  expect(state.seen).toContain('script-src-elem');
});

test('no page can show the application in a frame', async ({ page }) => {
  // The policy allows no frame at all, so a page of the same origin proves it without a second server.
  await page.route('/frame-host', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<iframe src="/quote"></iframe>' }),
  );
  const framedHeading = () =>
    page.evaluate(() => document.querySelector('iframe')?.contentDocument?.querySelector('h1')?.textContent);

  // Without the headers the frame does show the application, so the check below can fail.
  await page.route('/quote', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ status: 200, contentType: 'text/html', body: await response.text() });
  });
  await page.goto('/frame-host');
  await expect.poll(framedHeading).toBe('Request a quote');

  await page.unroute('/quote');
  const blocked = page.waitForResponse('/quote');
  await page.reload();
  await blocked;
  await page.waitForTimeout(1000);
  expect(await framedHeading()).toBeUndefined();
});

test('the build holds no source map and no font inside the styles', () => {
  const files = readdirSync(dist, { recursive: true, encoding: 'utf8' });
  expect(files.filter((name) => name.endsWith('.js')).length).toBeGreaterThan(0);
  expect(files.filter((name) => name.endsWith('.map'))).toEqual([]);
  for (const name of files.filter((file) => /\.(?:js|css)$/.test(file))) {
    const text = readFileSync(join(dist, name), 'utf8');
    expect(text, name).not.toContain('sourceMappingURL');
    expect(text, name).not.toContain('data:font');
  }
});
