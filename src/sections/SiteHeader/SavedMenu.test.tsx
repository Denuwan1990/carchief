import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { StockId } from '@/domain';
import { LookupSource } from '@/test/lookupSource';
import { renderInApp } from '@/test/renderApp';

import { SavedMenu } from './SavedMenu';

const SWIFT = 'STK165047' as StockId;
const RESERVED = 'CCD-104312' as StockId;
const LONGEST = 'CCD-104610' as StockId;

async function openSaved(initialSaved: readonly StockId[], inventorySource?: LookupSource) {
  const user = userEvent.setup();
  renderInApp(<SavedMenu />, { initialSaved, inventorySource });
  const trigger = screen.getByRole('button', { name: /^Saved/ });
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

  it('moves focus to the next title, the previous title and then the list title when vehicles are removed', async () => {
    const { user, panel } = await openSaved([SWIFT, RESERVED, LONGEST]);
    const title = (stockId: StockId) =>
      within(panel).getByRole('button', { name: new RegExp(`${stockId}, view details`) });
    const remove = (stockId: StockId) =>
      user.click(within(panel).getByRole('button', { name: new RegExp(`^Remove .*${stockId}`) }));
    await within(panel).findByRole('button', { name: new RegExp(`${LONGEST}, view details`) });
    await remove(RESERVED);
    expect(title(LONGEST)).toHaveFocus();
    await remove(LONGEST);
    expect(title(SWIFT)).toHaveFocus();
    await remove(SWIFT);
    expect(within(panel).getByText('Saved vehicles')).toHaveFocus();
  });

  it('skips a neighbour that has no title to focus', async () => {
    const source = new LookupSource();
    source.missing = [RESERVED];
    const { user, panel } = await openSaved([SWIFT, RESERVED, LONGEST], source);
    await within(panel).findByText('No longer listed');
    await user.click(within(panel).getByRole('button', { name: new RegExp(`^Remove .*${SWIFT}`) }));
    expect(within(panel).getByRole('button', { name: new RegExp(`${LONGEST}, view details`) })).toHaveFocus();
  });

  it('says that saved vehicles could not be loaded, never that there are none, and recovers', async () => {
    const source = new LookupSource();
    source.isDown = true;
    const { user, panel } = await openSaved([SWIFT, RESERVED], source);
    expect(await within(panel).findByRole('alert')).toHaveTextContent('2 vehicles could not be loaded.');
    expect(within(panel).queryByText(/No saved vehicles yet/)).not.toBeInTheDocument();
    expect(within(panel).getByText(SWIFT)).toBeVisible();
    source.isDown = false;
    await user.click(within(panel).getByRole('button', { name: 'Try again' }));
    expect(await within(panel).findByRole('button', { name: /STK165047, view details/ })).toBeVisible();
    expect(within(panel).queryByRole('alert')).not.toBeInTheDocument();
    // The pressed button is gone: focus goes to the title of the list, not to the top of the page.
    expect(within(panel).getByText('Saved vehicles')).toHaveFocus();
  });

  it('keeps focus on Try again when the retry fails too', async () => {
    const source = new LookupSource();
    source.isDown = true;
    const { user, panel } = await openSaved([SWIFT], source);
    const retry = await within(panel).findByRole('button', { name: 'Try again' });
    await user.click(retry);
    await waitFor(() => {
      expect(source.asked).toHaveLength(2);
    });
    expect(await within(panel).findByRole('button', { name: 'Try again' })).toHaveFocus();
  });

  it('says that it is loading while nothing has arrived', async () => {
    const source = new LookupSource();
    source.isStuck = true;
    const { panel } = await openSaved([SWIFT], source);
    expect(within(panel).getByRole('status', { name: 'Loading vehicles' })).toBeInTheDocument();
    expect(within(panel).queryByText(/No saved vehicles yet/)).not.toBeInTheDocument();
  });

  it('names a vehicle that is no longer listed and lets the visitor remove it', async () => {
    const source = new LookupSource();
    source.missing = [RESERVED];
    const { user, panel } = await openSaved([SWIFT, RESERVED], source);
    const row = (await within(panel).findByText('No longer listed')).closest('li');
    expect(row).toHaveTextContent(RESERVED);
    expect(within(panel).queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
    await user.click(within(panel).getByRole('button', { name: /^Remove \W?CCD-104312\W?$/ }));
    expect(within(panel).queryByText('No longer listed')).not.toBeInTheDocument();
    expect(within(panel).getByText(SWIFT)).toBeVisible();
  });

  it('still says that nothing is saved when nothing is', async () => {
    const { panel } = await openSaved([]);
    expect(within(panel).getByText(/No saved vehicles yet/)).toBeVisible();
  });

  it('moves focus to the title when a vehicle that failed is removed', async () => {
    const source = new LookupSource();
    source.isDown = true;
    const { user, panel } = await openSaved([SWIFT, RESERVED], source);
    await within(panel).findByRole('alert');
    await user.click(within(panel).getByRole('button', { name: /^Remove \W?STK165047\W?$/ }));
    expect(within(panel).queryByText(SWIFT)).not.toBeInTheDocument();
    expect(within(panel).getByText('Saved vehicles')).toHaveFocus();
  });
});
