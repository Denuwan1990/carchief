import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { StockId } from '@/domain';
import { renderInApp } from '@/test/renderApp';

import { SavedMenu } from './SavedMenu';

const SWIFT = 'STK165047' as StockId;
const RESERVED = 'CCD-104312' as StockId;

async function openSaved(initialSaved: readonly StockId[]) {
  const user = userEvent.setup();
  renderInApp(<SavedMenu />, { initialSaved });
  const trigger = screen.getByRole('button', { name: /^Saved, / });
  await user.click(trigger);
  return { user, trigger, panel: screen.getByRole('region', { name: 'Saved vehicles' }) };
}

describe('SavedMenu', () => {
  it('opens the preview from a title, and Escape returns to that title in the open list', async () => {
    const { user, trigger, panel } = await openSaved([SWIFT, RESERVED]);
    const title = await within(panel).findByRole('button', {
      name: '2024 Suzuki Swift Hybrid MZ, STK165047, view details',
    });
    await user.click(title);
    expect(await screen.findByRole('dialog', { name: '2024 Suzuki Swift Hybrid MZ' })).toBeVisible();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await waitFor(() => {
      expect(title).toHaveFocus();
    });
    await user.keyboard('{Escape}');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
  });

  it('reaches the quote of the saved stock ID in two actions and closes everything', async () => {
    const { user, trigger, panel } = await openSaved([SWIFT]);
    await user.click(await within(panel).findByRole('button', { name: /STK165047, view details/ }));
    await user.click(await screen.findByRole('link', { name: /^Request a quote for .*STK165047/ }));
    expect(screen.getByTestId('location')).toHaveTextContent('/quote?stock=STK165047');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('never offers a quote for a reserved vehicle', async () => {
    const { user, panel } = await openSaved([RESERVED]);
    await user.click(await within(panel).findByRole('button', { name: /CCD-104312, view details/ }));
    const preview = await screen.findByRole('dialog');
    expect(within(preview).queryByRole('link', { name: /^Request a quote for/ })).not.toBeInTheDocument();
    expect(within(preview).getByRole('link', { name: 'Find a similar car' })).toBeVisible();
  });

  it('still removes a vehicle without opening it', async () => {
    const { user, panel } = await openSaved([SWIFT]);
    await user.click(await within(panel).findByRole('button', { name: /^Remove .*STK165047/ }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(within(panel).queryByText(SWIFT)).not.toBeInTheDocument();
  });
});
