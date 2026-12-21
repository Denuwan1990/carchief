import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Heart, X } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import { IconButton } from './IconButton';

describe('IconButton', () => {
  it('uses its required label as the accessible name', () => {
    render(<IconButton icon={X} label="Close" />);
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it('keeps a constant name and reports the pressed state', async () => {
    const user = userEvent.setup();
    const onPressedChange = vi.fn();
    const { rerender } = render(
      <IconButton
        icon={Heart}
        label="Save 2024 Suzuki Swift Hybrid, STK165047"
        isPressed={false}
        onPress={onPressedChange}
      />,
    );
    const button = screen.getByRole('button', { name: 'Save 2024 Suzuki Swift Hybrid, STK165047' });
    expect(button).toHaveAttribute('aria-pressed', 'false');
    await user.click(button);
    expect(onPressedChange).toHaveBeenCalledTimes(1);
    rerender(
      <IconButton
        icon={Heart}
        label="Save 2024 Suzuki Swift Hybrid, STK165047"
        isPressed
        onPress={onPressedChange}
      />,
    );
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveAccessibleName('Save 2024 Suzuki Swift Hybrid, STK165047');
  });

  it('exposes variant and size for styling', () => {
    render(<IconButton icon={X} label="Close" variant="onPhoto" size="sm" />);
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('data-variant', 'onPhoto');
    expect(button).toHaveAttribute('data-size', 'sm');
  });
});
