import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CompareButton } from './CompareButton';

const name = 'Compare 2024 Suzuki Swift Hybrid MZ, STK165047';

describe('CompareButton', () => {
  it('keeps the visible label at the start of the accessible name in both states (WCAG 2.5.3)', () => {
    const { rerender } = render(
      <CompareButton label="Compare" accessibleName={name} isCompared={false} onToggle={vi.fn()} />,
    );
    const button = screen.getByRole('button', { name });
    expect(button).toHaveTextContent('Compare');
    expect(button).toHaveAttribute('aria-pressed', 'false');
    rerender(<CompareButton label="Compare" accessibleName={name} isCompared onToggle={vi.fn()} />);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveTextContent('Compare');
  });

  it('calls onToggle when pressed', async () => {
    const onToggle = vi.fn();
    render(<CompareButton label="Compare" accessibleName={name} isCompared={false} onToggle={onToggle} />);
    await userEvent.click(screen.getByRole('button'));
    expect(onToggle).toHaveBeenCalledTimes(1);
  });

  it('at the limit is unavailable but focusable, ignores presses and explains why', async () => {
    const onToggle = vi.fn();
    render(
      <CompareButton
        label="Compare"
        accessibleName={name}
        isCompared={false}
        limitMessage="Comparison is full (3 of 3). Remove a vehicle to add another."
        onToggle={onToggle}
      />,
    );
    const button = screen.getByRole('button', { name });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    button.focus();
    expect(button).toHaveFocus();
    expect(button).toHaveAccessibleDescription(
      'Comparison is full (3 of 3). Remove a vehicle to add another.',
    );
    await userEvent.click(button);
    expect(onToggle).not.toHaveBeenCalled();
  });

  it('keeps the limit explanation out of the visual layout so card actions stay aligned', () => {
    render(
      <CompareButton
        label="Compare"
        accessibleName={name}
        isCompared={false}
        limitMessage="Comparison is full (3 of 3). Remove a vehicle to add another."
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getByText('Comparison is full (3 of 3). Remove a vehicle to add another.')).toHaveClass(
      'cc-visually-hidden',
    );
  });

  it('lets a compared vehicle be removed while the comparison is full', async () => {
    const onToggle = vi.fn();
    render(
      <CompareButton
        label="Compare"
        accessibleName={name}
        isCompared
        limitMessage="Comparison is full (3 of 3). Remove a vehicle to add another."
        onToggle={onToggle}
      />,
    );
    const button = screen.getByRole('button', { name });
    expect(button).not.toHaveAttribute('aria-disabled');
    expect(button).not.toHaveAccessibleDescription();
    await userEvent.click(button);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});
