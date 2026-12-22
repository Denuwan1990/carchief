import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    /** Highest position of the footer seen while the page loaded, from the top of the window. */
    footerSeenAt?: number;
  }
}

test('the quote page keeps its place while the vehicle loads', async ({ page }) => {
  await page.addInitScript(() => {
    const watch = () => {
      const footer = document.querySelector('footer');
      if (footer) {
        window.footerSeenAt = Math.min(window.footerSeenAt ?? Infinity, footer.getBoundingClientRect().top);
      }
      requestAnimationFrame(watch);
    };
    requestAnimationFrame(watch);
  });
  await page.goto('/quote?stock=STK165047');
  await expect(page.getByRole('button', { name: 'Send quote request' })).toBeAttached();
  // The footer would jump down if the loading state were shorter than the window.
  const { seenAt, height } = await page.evaluate(() => ({
    seenAt: window.footerSeenAt ?? 0,
    height: window.innerHeight,
  }));
  expect(seenAt).toBeGreaterThanOrEqual(height);
});
