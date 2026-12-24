import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

import { expect, test } from './fixtures';

/** Local photographs: formats, sizes, reserved space, labels and the shipping story in the hero. */

const hero = (page: Page) => page.getByRole('region', { name: 'Featured stories' });

async function openPortSlide(page: Page) {
  await page.goto('/');
  await hero(page)
    .getByRole('button', { name: /^Slide 3 of 3/ })
    .click();
  await expect(hero(page).getByRole('group', { name: 'Slide 3 of 3' })).toHaveAttribute(
    'data-current',
    'true',
  );
}

test('vehicle photographs load from this site in a modern format and at a fitting size', async ({ page }) => {
  await page.goto('/');
  const photo = page.getByRole('img', { name: /Suzuki Swift \(Silver\).*Representative photo/ }).first();
  await photo.scrollIntoViewIfNeeded();
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  const { file, shown, density, ratio } = await photo.evaluate((img: HTMLImageElement) => ({
    file: img.currentSrc,
    shown: img.getBoundingClientRect().width,
    density: devicePixelRatio,
    ratio: img.getBoundingClientRect().width / img.getBoundingClientRect().height,
  }));
  expect(file).toMatch(/suzuki-swift-(400|800)\S*\.avif$/);
  const width = Number(/swift-(\d+)/.exec(file)?.[1]);
  expect(width).toBeGreaterThanOrEqual(Math.min(800, shown * density * 0.98));
  expect(ratio).toBeCloseTo(4 / 3, 1);
});

test('photographs far below the fold wait, and none moves the page when it arrives', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  const requested: string[] = [];
  page.on('request', (request) => {
    if (/\.(avif|webp)$/.test(request.url())) requested.push(request.url());
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Premium collection' })).toBeAttached();
  await page.waitForLoadState('networkidle');
  const cx60 = page.getByRole('img', { name: /Mazda CX-60/ }).first();
  expect(requested.filter((url) => url.includes('car-carrier'))).toEqual([]);
  const before = await cx60.evaluate((img) => img.getBoundingClientRect().height);
  expect(before).toBeGreaterThan(200);
  await cx60.scrollIntoViewIfNeeded();
  await expect
    .poll(() => cx60.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0))
    .toBe(true);
  expect(await cx60.evaluate((img) => img.getBoundingClientRect().height)).toBe(before);
});

test('the preview says that the photograph is not this vehicle, and links to the credits', async ({
  page,
  dataSource,
}) => {
  await page.goto('/');
  await page
    .getByRole('button', { name: /STK165047, view details/ })
    .first()
    .click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText(/shows the same model, not this vehicle/)).toBeVisible();
  // The proposed API carries no credit of a photograph, so in HTTP mode the note has no link beside it.
  if (dataSource === 'http') {
    await expect(dialog.getByRole('link', { name: 'Photo credits' })).toHaveCount(0);
    await page.goto('/info/image-credits');
  } else {
    await dialog.getByRole('link', { name: 'Photo credits' }).click();
  }
  await expect(page.getByRole('heading', { level: 1, name: 'Image credits' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'CC BY-SA 4.0' })).toHaveCount(5);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((violation) => violation.id)).toEqual([]);
});

for (const [width, height] of [
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
  [2560, 1300],
] as const) {
  test(`the shipping slide is composed at ${String(width)} by ${String(height)}`, async ({ page }) => {
    test.skip(test.info().project.name === 'chromium-phone', 'the size is set in the test');
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const firstHeight = (await hero(page).boundingBox())!.height;
    await openPortSlide(page);
    const photo = hero(page).locator('[data-current] img');
    await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    const heroBox = (await hero(page).boundingBox())!;
    const box = (await photo.boundingBox())!;
    // The slide never changes the height of the hero.
    expect(heroBox.height).toBe(firstHeight);
    // The picture reaches the top and the end of the hero, so no empty band sits beside the words.
    // On wide screens it starts above the hero, which cuts off sky.
    expect(box.y).toBeLessThanOrEqual(heroBox.y + 0.5);
    expect(box.x + box.width).toBeCloseTo(width, 0);
    // The ship spans 7.5% to 92% of the picture; it is fully opaque from 46%, so more than half stays clear.
    // From the deck to the waterline the hull is in view, with water under it.
    const shipBottom = box.y + box.height * 0.69;
    expect(box.y + box.height * 0.42).toBeGreaterThan(heroBox.y);
    expect(shipBottom).toBeLessThan(heroBox.y + heroBox.height);
    // The browser knows how wide the picture is drawn, so it takes no larger file than it needs.
    if ((await page.evaluate(() => devicePixelRatio)) === 1) {
      const file = await photo.evaluate((img: HTMLImageElement) => img.currentSrc);
      expect(file).toMatch(width === 1024 || width === 768 ? /car-carrier-768/ : /car-carrier-1280/);
    }
    await expect(hero(page).getByText('Illustrative photo, not a CarChief route')).toBeVisible();
  });
}

/** The vehicles in the two hero pictures of cars, as fractions of the picture (left, right, top, bottom). */
const vehicles = { left: 0.298, right: 0.905, top: 0.19, bottom: 0.71 };

for (const [width, height] of [
  [768, 1024],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
  [2560, 1300],
] as const) {
  for (const language of ['en', 'ar', 'fr'] as const) {
    test(`hero vehicles stay whole and clear of the words at ${String(width)} px in ${language}`, async ({
      page,
    }) => {
      test.skip(test.info().project.name === 'chromium-phone', 'the size is set in the test');
      await page.setViewportSize({ width, height });
      await page.goto('/');
      await page.getByRole('combobox', { name: 'Language' }).selectOption(language);
      await expect(page.locator('html')).toHaveAttribute('lang', language);
      const region = page.locator('main section[aria-roledescription]').first();
      const heights = new Set<number>();
      for (const index of [0, 1]) {
        const slide = region.locator('[role="group"]').nth(index);
        if (index === 1) await region.getByRole('button', { name: /2.*3/ }).click();
        await expect(slide).toHaveAttribute('data-current', 'true');
        const picture = slide.locator('img');
        await expect
          .poll(() => picture.evaluate((img: HTMLImageElement) => img.naturalWidth))
          .toBeGreaterThan(1);
        const box = (await picture.boundingBox())!;
        const area = (await region.boundingBox())!;
        heights.add(area.height);
        const left = box.x + box.width * vehicles.left;
        const right = box.x + box.width * vehicles.right;
        const top = box.y + box.height * vehicles.top;
        const bottom = box.y + box.height * vehicles.bottom;
        expect(left).toBeGreaterThanOrEqual(0);
        expect(right).toBeLessThanOrEqual(width);
        expect(top).toBeGreaterThanOrEqual(area.y);
        expect(bottom).toBeLessThanOrEqual(area.y + area.height);
        // The words themselves and the buttons around them, not the empty rest of their column.
        const lines = await slide.locator('> :first-child').evaluate((copy) => {
          const rects = [...copy.querySelectorAll('a')].map((link) => link.getBoundingClientRect());
          const texts = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
          while (texts.nextNode()) {
            const range = document.createRange();
            range.selectNodeContents(texts.currentNode);
            rects.push(...range.getClientRects());
          }
          return rects.map((rect) => [rect.left, rect.right] as const);
        });
        const words = [Math.min(...lines.map(([start]) => start)), Math.max(...lines.map(([, end]) => end))];
        if (language === 'ar') expect(right).toBeLessThanOrEqual(words[0]!);
        else expect(left).toBeGreaterThanOrEqual(words[1]!);
        // Arabic moves the picture to the other side. It never flips it, so no car changes its driving side.
        const flips = await picture.evaluate((img) =>
          [img, img.closest('[data-subject]')!].flatMap((element) => {
            const style = getComputedStyle(element);
            return [style.transform, style.scale, style.rotate];
          }),
        );
        expect(new Set(flips)).toEqual(new Set(['none']));
        // The fade covers the calm side of the picture, not the cars. At most a sliver of the first car is softened.
        const fadeEnd = await picture.evaluate(
          (img) => parseFloat(getComputedStyle(img).getPropertyValue('--photo-fade-until')) / 100,
        );
        const calmSide = language === 'ar' ? 1 - vehicles.right : vehicles.left;
        expect(fadeEnd).toBeLessThanOrEqual(calmSide + 0.025);
      }
      expect(heights.size).toBe(1);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0);
    });
  }
}

test.describe('contrast over the pictures', () => {
  // This test hides the words with a style of its own, which the content policy would block.
  test.use({ bypassCSP: true });

  for (const width of [768, 1024, 1280, 1440, 1920]) {
    for (const language of ['en', 'ar', 'fr'] as const) {
      test(`hero words stay readable over the pictures at ${String(width)} px in ${language}`, async ({
        page,
      }) => {
        test.skip(test.info().project.name !== 'chromium', 'measured once, from the pixels on screen');
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.setViewportSize({ width, height: 900 });
        await page.goto('/');
        await page.getByRole('combobox', { name: 'Language' }).selectOption(language);
        await expect(page.locator('html')).toHaveAttribute('lang', language);
        const region = page.locator('main section[aria-roledescription]').first();
        for (const index of [0, 1, 2]) {
          const slide = region.locator('[role="group"]').nth(index);
          if (index > 0) {
            await region.getByRole('button', { name: new RegExp(`${String(index + 1)}.*3.*:`) }).click();
          }
          await expect(slide).toHaveAttribute('data-current', 'true');
          await expect
            .poll(() => slide.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
            .toBeGreaterThan(1);
          const words = await slide.locator('> :first-child').evaluate((copy) => {
            const found: { text: string; color: string; rect: number[] }[] = [];
            const texts = document.createTreeWalker(copy, NodeFilter.SHOW_TEXT);
            while (texts.nextNode()) {
              const range = document.createRange();
              range.selectNodeContents(texts.currentNode);
              const color = getComputedStyle(texts.currentNode.parentElement!).color;
              for (const { x, y, width: w, height: h } of range.getClientRects())
                found.push({ text: texts.currentNode.textContent!, color, rect: [x, y, w, h] });
            }
            return found;
          });
          const hidden = await page.addStyleTag({
            content:
              'main section:first-of-type * { color: transparent !important; transition: none !important; }',
          });
          const screen = (await page.screenshot()).toString('base64');
          await hidden.evaluate((style) => {
            (style as HTMLStyleElement).remove();
          });
          const lowest = await page.evaluate(
            async ({ source, lines }) => {
              const image = new Image();
              image.src = `data:image/png;base64,${source}`;
              await image.decode();
              const canvas = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
              canvas.drawImage(image, 0, 0);
              const luminance = (rgb: number[]) => {
                const [r, g, b] = rgb.map((value) => {
                  const part = value / 255;
                  return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
                });
                return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
              };
              return lines.map(({ text, color, rect }) => {
                const front = luminance(
                  color
                    .match(/[\d.]+/g)!
                    .slice(0, 3)
                    .map(Number),
                );
                const { data } = canvas.getImageData(rect[0]!, rect[1]!, rect[2]!, rect[3]!);
                let ratio = 21;
                for (let at = 0; at < data.length; at += 4) {
                  const back = luminance([data[at]!, data[at + 1]!, data[at + 2]!]);
                  ratio = Math.min(ratio, (Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05));
                }
                return { text, ratio };
              });
            },
            { source: screen, lines: words },
          );
          for (const { text, ratio } of lowest)
            expect(ratio, `slide ${String(index + 1)}: ${text}`).toBeGreaterThanOrEqual(4.5);
        }
      });
    }
  }
});

test('phones keep the words and do not download any hero picture', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const requested: string[] = [];
  page.on('request', (request) => {
    if (/hero-|car-carrier/.test(request.url())) requested.push(request.url());
  });
  await openPortSlide(page);
  for (const picture of await hero(page).locator('img').all()) await expect(picture).toBeHidden();
  await page.waitForLoadState('networkidle');
  expect(requested).toEqual([]);
});

test('each hero picture is downloaded once, in one format', async ({ page }) => {
  test.skip(test.info().project.name === 'chromium-phone', 'the size is set in the test');
  await page.setViewportSize({ width: 1440, height: 900 });
  const requested: string[] = [];
  page.on('request', (request) => {
    const file = /(hero-[a-z]+|car-carrier)-\d+.*\.(avif|webp)$/.exec(request.url());
    if (file) requested.push(`${file[1]!}.${file[2]!}`);
  });
  await page.goto('/');
  await expect
    .poll(() =>
      hero(page)
        .locator('img')
        .first()
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBeGreaterThan(1);
  await page.waitForLoadState('networkidle');
  // Safari starts with the plain image before it knows the other formats, so that one must cost nothing.
  expect(requested.sort()).toEqual(['car-carrier.avif', 'hero-courtyard.avif', 'hero-hall.avif']);
});
