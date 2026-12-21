import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Alert } from './Alert';

describe('Alert', () => {
  it('renders the title as a heading at the requested level with the body text', () => {
    render(
      <Alert tone="warning" title="Shipping schedule changed" headingLevel={2}>
        The next sailing to Hambantota leaves on 14 March.
      </Alert>,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Shipping schedule changed' })).toBeInTheDocument();
    expect(screen.getByText('The next sailing to Hambantota leaves on 14 March.')).toBeInTheDocument();
  });

  it('defaults the title heading to level 3', () => {
    render(<Alert title="Price reduced">The price of STK165047 dropped.</Alert>);
    expect(screen.getByRole('heading', { level: 3, name: 'Price reduced' })).toBeInTheDocument();
  });

  it('has no live role unless it is urgent', () => {
    const { rerender } = render(<Alert tone="error">We could not send your request.</Alert>);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    rerender(
      <Alert tone="error" isUrgent>
        We could not send your request.
      </Alert>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('We could not send your request.');
  });

  it('exposes the tone for styling and pairs every tone with a decorative icon', () => {
    const tones = ['error', 'warning', 'info', 'success', 'neutral'] as const;
    for (const tone of tones) {
      const { container, unmount } = render(<Alert tone={tone}>Message</Alert>);
      const root = container.firstElementChild;
      expect(root).toHaveAttribute('data-tone', tone);
      expect(root?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      unmount();
    }
  });

  it('renders an optional action', () => {
    render(
      <Alert tone="info" action={<button type="button">View shipping times</button>}>
        Sailings to Mombasa are weekly.
      </Alert>,
    );
    expect(screen.getByRole('button', { name: 'View shipping times' })).toBeInTheDocument();
  });
});
