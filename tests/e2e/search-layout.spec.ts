import { expect, test } from './fixtures';

const LANGUAGES = ['en', 'fr', 'ar'] as const;
const WIDTHS = [768, 1024, 1280, 1440] as const;
// The longest values a visitor can choose, and the empty state with its example and "choose a make first".
const ROUTES = ['/?make=Mitsubishi&yearFrom=2024&yearTo=2026&priceMin=75000&priceMax=100000', '/'] as const;

/** Search fields whose current text or placeholder is wider than the room the field gives it. */
function truncatedSearchFields() {
  const form = document.querySelector('[role="search"]');
  if (form === null) return ['no search form'];
  const context = document.createElement('canvas').getContext('2d');
  if (context === null) return ['no canvas'];
  const cut: string[] = [];
  for (const field of form.querySelectorAll<HTMLInputElement | HTMLSelectElement>('input, select')) {
    if (field.offsetParent === null) continue;
    const text =
      field instanceof HTMLSelectElement
        ? (field.options[field.selectedIndex]?.text ?? '')
        : field.value || field.placeholder;
    if (text === '') continue;
    const style = getComputedStyle(field);
    context.font = style.font;
    const needed =
      context.measureText(text.trim()).width +
      Number.parseFloat(style.paddingInlineStart) +
      Number.parseFloat(style.paddingInlineEnd);
    if (needed > field.clientWidth + 1)
      cut.push(`${text.trim()} (${String(Math.round(needed))} > ${String(field.clientWidth)})`);
  }
  return cut;
}

test.describe('search panel shows every chosen value in full', () => {
  for (const language of LANGUAGES) {
    for (const width of WIDTHS) {
      test(`${language} at ${String(width)} px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto('/');
        await page.getByRole('combobox', { name: 'Language' }).selectOption(language);
        for (const route of ROUTES) {
          // The tab remembers the language, so it is chosen once.
          await page.goto(route);
          await expect(page.locator('html')).toHaveAttribute('lang', language);
          await expect(page.getByRole('search')).toBeVisible();
          expect(await page.evaluate(truncatedSearchFields)).toEqual([]);
        }
      });
    }
  }
});

test.describe('fields that share a row line up', () => {
  for (const width of [1024, 1440]) {
    test(`keyword, make and model at ${String(width)} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const search = page.getByRole('search', { name: 'Search vehicles' });
      const boxes = await Promise.all(
        ['Stock ID, make or model', 'Make', 'Model'].map((name) =>
          search
            .getByRole('combobox', { name, exact: true })
            .locator('xpath=ancestor::*[@data-field-part="control"][1]')
            .boundingBox(),
        ),
      );
      const edges = boxes.map((found) => [found?.y, found?.height]);
      expect(edges).toEqual([edges[0], edges[0], edges[0]]);
    });
  }
});
