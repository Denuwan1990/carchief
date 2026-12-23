import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { StockId } from '@/domain';
import { QuoteRequestPage } from '@/sections';
import { InventoryError, LocalInventorySource } from '@/services';
import { renderInApp } from '@/test/renderApp';

/** One vehicle request fails until `isDown` is false. */
class UnsteadySource extends LocalInventorySource {
  isDown = true;
  asked = 0;
  override getByStockId(stockId: StockId, signal?: AbortSignal) {
    this.asked += 1;
    return this.isDown
      ? Promise.reject(new InventoryError('unavailable', 'Unavailable in this test.'))
      : super.getByStockId(stockId, signal);
  }
}

function openQuote(stock: string) {
  const source = new UnsteadySource();
  renderInApp(<QuoteRequestPage stock={stock} />, { inventorySource: source });
  return { source, user: userEvent.setup() };
}

describe('Quote page when the vehicle cannot be loaded', () => {
  it('says so and never that the stock ID is unknown, and still offers a general quote', async () => {
    openQuote('STK165047');
    const alert = await screen.findByRole('alert');
    expect(within(alert).getByRole('heading', { level: 2 })).toHaveTextContent(
      'We could not load this vehicle',
    );
    expect(alert).toHaveTextContent('STK165047');
    expect(screen.queryByText(/could not find stock ID/)).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /What would you like a quote for/ })).toBeInTheDocument();
  });

  it('shows the vehicle after a successful retry and moves focus to the page heading', async () => {
    const { source, user } = openQuote('STK165047');
    const retry = await screen.findByRole('button', { name: 'Try again' });
    source.isDown = false;
    await user.click(retry);
    expect(await screen.findByRole('region', { name: 'Vehicle' })).toHaveTextContent('STK165047');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it('keeps focus and the typed text when the retry fails too', async () => {
    const { source, user } = openQuote('STK165047');
    const retry = await screen.findByRole('button', { name: 'Try again' });
    const message = screen.getByRole('textbox', { name: /What would you like a quote for/ });
    await user.type(message, 'A small hybrid');
    await user.click(retry);
    await waitFor(() => {
      expect(source.asked).toBe(2);
    });
    expect(await screen.findByRole('button', { name: 'Try again' })).toHaveFocus();
    expect(message).toHaveValue('A small hybrid');
    expect(message).toBeInTheDocument();
  });

  it('still says that a stock ID is not found when the answer is that it is not listed', async () => {
    const { source, user } = openQuote('STK999999');
    const retry = await screen.findByRole('button', { name: 'Try again' });
    source.isDown = false;
    await user.click(retry);
    expect(await screen.findByText(/We could not find stock ID/)).toBeVisible();
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });
});
