import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { VehiclePrice } from './VehiclePrice';

describe('VehiclePrice', () => {
  it('shows a known price isolated as left-to-right text', () => {
    render(<VehiclePrice price={{ kind: 'amount', amount: 'USD 14,900' }} />);
    const amount = screen.getByText('USD 14,900');
    expect(amount.closest('bdi')).toHaveAttribute('dir', 'ltr');
  });

  it('announces the previous price of a discount and shows the saving', () => {
    render(
      <VehiclePrice
        price={{
          kind: 'discounted',
          amount: 'USD 52,800',
          previous: 'USD 55,500',
          previousLabel: 'Previous price',
          saving: 'Save USD 2,700',
        }}
      />,
    );
    const previous = screen.getByText('USD 55,500').closest('s');
    expect(previous).toHaveTextContent('Previous price USD 55,500');
    expect(screen.getByText('USD 52,800')).toBeInTheDocument();
    expect(screen.getByText('Save USD 2,700')).toBeInTheDocument();
  });

  it('shows a message, never a number, for a price on request', () => {
    const { container } = render(<VehiclePrice price={{ kind: 'message', text: 'Price on request' }} />);
    expect(screen.getByText('Price on request')).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/\d/);
  });

  it('shows the demonstration note when given', () => {
    render(<VehiclePrice price={{ kind: 'amount', amount: 'USD 14,900' }} note="Demonstration price" />);
    expect(screen.getByText('Demonstration price')).toBeInTheDocument();
  });
});
