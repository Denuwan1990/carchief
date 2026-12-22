import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ArrowRight } from 'lucide-react';
import { RouterProvider } from 'react-aria-components';
import { describe, expect, it, vi } from 'vitest';

import { ButtonLink } from './ButtonLink';

describe('ButtonLink', () => {
  it('is a real link with an href, styled as a button variant', () => {
    render(
      <ButtonLink href="/?browse=all" variant="secondary">
        Browse stock
      </ButtonLink>,
    );
    const link = screen.getByRole('link', { name: 'Browse stock' });
    expect(link).toHaveAttribute('href', '/?browse=all');
    expect(link).toHaveAttribute('data-variant', 'secondary');
  });

  it('keeps decorative icons out of the accessible name', () => {
    render(
      <ButtonLink href="/info/find-a-car" endIcon={ArrowRight}>
        Find a car for me
      </ButtonLink>,
    );
    expect(screen.getByRole('link', { name: 'Find a car for me' })).toBeInTheDocument();
  });

  it('navigates through the router provider on click, without a full page load', async () => {
    const navigate = vi.fn();
    render(
      <RouterProvider navigate={navigate}>
        <ButtonLink href="/info/request-quote">Request a quote</ButtonLink>
      </RouterProvider>,
    );
    await userEvent.click(screen.getByRole('link', { name: 'Request a quote' }));
    expect(navigate).toHaveBeenCalledWith('/info/request-quote', undefined);
  });

  it('accepts an accessible name that starts with the visible label', () => {
    render(
      <ButtonLink href="/info/shipping-guide" accessibleName="Shipping guide, opens a simulated page">
        Shipping guide
      </ButtonLink>,
    );
    expect(screen.getByRole('link', { name: 'Shipping guide, opens a simulated page' })).toBeInTheDocument();
  });
});
