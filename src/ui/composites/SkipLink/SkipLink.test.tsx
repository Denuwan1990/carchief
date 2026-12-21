import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { SkipLink } from './SkipLink';

describe('SkipLink', () => {
  it('is the first tab stop and links to the target', async () => {
    const user = userEvent.setup();
    render(
      <>
        <SkipLink targetId="main-content">Skip to main content</SkipLink>
        <nav aria-label="Main">
          <a href="/stock">Stock</a>
        </nav>
        <main id="main-content">Vehicles</main>
      </>,
    );
    await user.tab();
    const link = screen.getByRole('link', { name: 'Skip to main content' });
    expect(link).toHaveFocus();
    expect(link).toHaveAttribute('href', '#main-content');
  });

  it('moves focus to the target when activated, even when the target is not focusable', async () => {
    const user = userEvent.setup();
    render(
      <>
        <SkipLink targetId="main-content">Skip to main content</SkipLink>
        <main id="main-content">Vehicles</main>
      </>,
    );
    await user.tab();
    await user.keyboard('{Enter}');
    const main = screen.getByRole('main');
    expect(main).toHaveAttribute('tabindex', '-1');
    expect(main).toHaveFocus();
  });
});
