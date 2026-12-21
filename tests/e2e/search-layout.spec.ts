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
        for (const route of ROUTES) {
          await page.goto(route);
          if (language !== 'en') {
            await page.getByRole('combobox', { name: 'Language' }).selectOption(language);
            await expect(page.locator('html')).toHaveAttribute('lang', language);
          }
          await expect(page.getByRole('search')).toBeVisible();
          expect(await page.evaluate(truncatedSearchFields)).toEqual([]);
        }
      });
    }
  }
});
