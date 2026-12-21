import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { FilterChip } from './FilterChip';

describe('FilterChip', () => {
  it('shows the label and a remove button with the full accessible name', () => {
    render(<FilterChip label="Make: Toyota" removeLabel="Remove filter Make: Toyota" onRemove={vi.fn()} />);
    expect(screen.getByText('Make: Toyota')).toBeInTheDocument();
    const button = screen.getByRole('button', { name: 'Remove filter Make: Toyota' });
    expect(button).toHaveAttribute('type', 'button');
  });

  it('calls onRemove when the remove button is pressed by pointer or keyboard', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    render(<FilterChip label="Make: Toyota" removeLabel="Remove filter Make: Toyota" onRemove={onRemove} />);
    await user.click(screen.getByRole('button', { name: 'Remove filter Make: Toyota' }));
    expect(onRemove).toHaveBeenCalledTimes(1);
    await user.keyboard('{Enter}');
    expect(onRemove).toHaveBeenCalledTimes(2);
  });

  it('has a single tab stop', async () => {
    const user = userEvent.setup();
    render(<FilterChip label="Make: Toyota" removeLabel="Remove filter Make: Toyota" onRemove={vi.fn()} />);
    await user.tab();
    expect(screen.getByRole('button')).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
  });
});
