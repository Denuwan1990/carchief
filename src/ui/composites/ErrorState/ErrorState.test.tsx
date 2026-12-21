import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ErrorState } from './ErrorState';

const baseProps = {
  title: 'We could not load vehicles',
  description: 'Check your connection and try again.',
  retryLabel: 'Try again',
  retryingLabel: 'Loading',
} as const;

describe('ErrorState', () => {
  it('is an alert with a heading and description', () => {
    render(<ErrorState {...baseProps} onRetry={vi.fn()} />);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('We could not load vehicles');
    expect(alert).toHaveTextContent('Check your connection and try again.');
    expect(screen.getByRole('heading', { level: 2, name: 'We could not load vehicles' })).toBeInTheDocument();
  });

  it('honours the heading level', () => {
    render(<ErrorState {...baseProps} headingLevel={3} onRetry={vi.fn()} />);
    expect(screen.getByRole('heading', { level: 3 })).toBeInTheDocument();
  });

  it('never moves focus when it appears', () => {
    render(<button type="button">Search vehicles</button>);
    const search = screen.getByRole('button', { name: 'Search vehicles' });
    search.focus();
    render(<ErrorState {...baseProps} onRetry={vi.fn()} />);
    expect(search).toHaveFocus();
  });

  it('calls onRetry when the retry button is pressed', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<ErrorState {...baseProps} onRetry={onRetry} />);
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('blocks a second retry while the first is pending', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<ErrorState {...baseProps} isRetrying onRetry={onRetry} />);
    const button = screen.getByRole('button', { name: 'Try again Loading' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    await user.click(button);
    button.focus();
    await user.keyboard('{Enter}');
    expect(onRetry).not.toHaveBeenCalled();
  });
});
