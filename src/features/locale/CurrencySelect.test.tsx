import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderInApp } from '@/test/renderApp';

import { CurrencySelect } from './CurrencySelect';
import { useCurrency } from './CurrencyProvider';

function CurrentCurrency() {
  return <span data-testid="currency">{useCurrency().currency.code}</span>;
}

describe('CurrencySelect', () => {
  it('names each currency by code and name and changes the display currency', async () => {
    const user = userEvent.setup();
    renderInApp(
      <>
        <CurrencySelect />
        <CurrentCurrency />
      </>,
    );
    const select = screen.getByRole('combobox', { name: 'Currency' });
    expect(select).toHaveValue('USD');
    expect(screen.getByRole('option', { name: 'GBP, British Pound' })).toBeInTheDocument();
    await user.selectOptions(select, 'GBP');
    expect(screen.getByTestId('currency')).toHaveTextContent('GBP');
  });

  it('says that prices use fixed sample rates', () => {
    renderInApp(<CurrencySelect />);
    expect(screen.getByRole('combobox', { name: 'Currency' })).toHaveAccessibleDescription(
      'Prices are converted at fixed sample rates for guidance. Your quote confirms the amount.',
    );
  });
});
