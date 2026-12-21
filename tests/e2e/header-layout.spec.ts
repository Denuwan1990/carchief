import { expect, test } from './fixtures';

const LANGUAGES = ['en', 'fr', 'ar'] as const;
const WIDTHS = [320, 390, 768, 1024, 1280] as const;

/**
 * Visible header controls squeezed into a narrow, tall box: the "letters
 * stacked vertically" failure. A full-width control whose label wraps onto
 * a second line is allowed.
 */
function tallHeaderControls() {
  const header = document.querySelector('header');
  if (header === null) return ['no header'];
  return [...header.querySelectorAll<HTMLElement>('button, a')]
    .filter((control) => {
      const box = control.getBoundingClientRect();
      return box.width > 0 && box.width < 144 && box.height > 52;
    })
    .map(
      (control) =>
        `${control.innerText.trim().slice(0, 24)} (${String(Math.round(control.getBoundingClientRect().height))}px)`,
    );
}

test.describe('header and page layout in every interface language', () => {
  for (const language of LANGUAGES) {
    for (const width of WIDTHS) {
      test(`${language} at ${String(width)} px: no horizontal scrolling and one-line header controls`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto('/');
        if (language !== 'en') {
          await page.getByRole('combobox', { name: 'Language' }).selectOption(language);
          await expect(page.locator('html')).toHaveAttribute('lang', language);
        }
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(0);
        expect(await page.evaluate(tallHeaderControls)).toEqual([]);
      });
    }
  }

  test('shows Saved and Help with visible text on a tablet', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    const header = page.getByRole('banner');
    await expect(header.getByRole('button', { name: 'Saved', exact: true }).getByText('Saved')).toBeVisible();
    await expect(header.getByRole('button', { name: 'Help' }).getByText('Help')).toBeVisible();
  });
});
