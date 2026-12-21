import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { demoVehicles } from '@/data';
import { renderInApp } from '@/test/renderApp';

import { ConnectedVehicleGrid } from '../vehicle-collection';
import { CompareTrayContainer } from './CompareTrayContainer';

const four = demoVehicles.slice(0, 4);
const ids = four.map((vehicle) => vehicle.stockId);

function page() {
  return (
    <main id="main-content" tabIndex={-1}>
      <ConnectedVehicleGrid label="Latest arrivals" vehicles={four} />
      <CompareTrayContainer id="compare-tray" />
    </main>
  );
}

beforeEach(() => {
  // A phone viewport: the tray starts collapsed.
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      media: query,
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CompareTrayContainer', () => {
  it('stays hidden until a vehicle is compared, then shows the count', async () => {
    const user = userEvent.setup();
    renderInApp(page());
    expect(screen.queryByRole('region', { name: 'Vehicle comparison' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Compare 2024 Suzuki Swift Hybrid MZ, STK165047' }));
    const tray = await screen.findByRole('region', { name: 'Vehicle comparison' });
    expect(within(tray).getByText('1 of 3 selected')).toBeVisible();
  });

  it('gives one collection-level line when the comparison is full', async () => {
    renderInApp(page(), { initialCompare: ids.slice(0, 3) });
    const tray = await screen.findByRole('region', { name: 'Vehicle comparison' });
    expect(within(tray).getByRole('status')).toHaveTextContent(
      '3 of 3 selected. Remove a vehicle to add another.',
    );
  });

  it('lists compared vehicles in the order they were added, by stock ID', async () => {
    const user = userEvent.setup();
    renderInApp(page(), { initialCompare: [ids[2], ids[0]].filter((id) => id !== undefined) });
    const tray = await screen.findByRole('region', { name: 'Vehicle comparison' });
    await user.click(within(tray).getByRole('button', { name: 'Show compared vehicles' }));
    const items = await within(tray).findAllByRole('listitem');
    expect(items[0]).toHaveTextContent(String(ids[2]));
    expect(items[1]).toHaveTextContent(String(ids[0]));
  });

  it('moves focus to the main content when the last vehicle is removed from the tray', async () => {
    const user = userEvent.setup();
    renderInApp(page(), { initialCompare: ids.slice(0, 1) });
    const tray = await screen.findByRole('region', { name: 'Vehicle comparison' });
    await user.click(within(tray).getByRole('button', { name: 'Show compared vehicles' }));
    await user.click(await within(tray).findByRole('button', { name: /^Remove .*, from the comparison$/ }));
    await waitFor(() => {
      expect(screen.queryByRole('region', { name: 'Vehicle comparison' })).not.toBeInTheDocument();
    });
    expect(document.getElementById('main-content')).toHaveFocus();
  });

  it('opens a comparison dialog with a named, focusable table region', async () => {
    const user = userEvent.setup();
    renderInApp(page(), { initialCompare: ids.slice(0, 2) });
    const tray = await screen.findByRole('region', { name: 'Vehicle comparison' });
    await user.click(within(tray).getByRole('button', { name: 'Compare now' }));
    const dialog = await screen.findByRole('dialog', { name: 'Compare vehicles' });
    const scroller = within(dialog).getByRole('region', { name: 'Comparison table' });
    expect(scroller).toHaveAttribute('tabindex', '0');
    const table = within(scroller).getByRole('table');
    expect(within(table).getAllByRole('columnheader')).toHaveLength(2);
    expect(within(table).getByRole('rowheader', { name: 'Stock ID' })).toBeVisible();
  });
});

describe('CompareTrayContainer Clear all with Undo', () => {
  const undoName = 'Undo, restore the comparison';

  it('clears, offers Undo with focus on it, and Undo brings the same vehicles back to the tray', async () => {
    const user = userEvent.setup();
    renderInApp(page(), { initialCompare: ids.slice(0, 3) });
    const tray = await screen.findByRole('region', { name: 'Vehicle comparison' });
    await user.click(within(tray).getByRole('button', { name: 'Clear all' }));

    expect(screen.queryByRole('region', { name: 'Vehicle comparison' })).not.toBeInTheDocument();
    const undo = await screen.findByRole('button', { name: undoName });
    expect(undo).toHaveFocus();
    expect(screen.getByText('Comparison cleared')).toBeInTheDocument();

    await user.keyboard('{Enter}');
    const restored = await screen.findByRole('region', { name: 'Vehicle comparison' });
    expect(within(restored).getByText('3 of 3 selected')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: undoName })).not.toBeInTheDocument();
    await waitFor(() => {
      expect(restored).toHaveFocus();
    });
    await user.click(within(restored).getByRole('button', { name: 'Show compared vehicles' }));
    const items = await within(restored).findAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(
      ids.slice(0, 3).map((id) => expect.stringContaining(String(id)) as unknown),
    );
  });

  it('keeps a vehicle compared after clearing and restores only what still fits, without duplicates', async () => {
    const user = userEvent.setup();
    renderInApp(page(), { initialCompare: ids.slice(0, 3) });
    const tray = await screen.findByRole('region', { name: 'Vehicle comparison' });
    await user.click(within(tray).getByRole('button', { name: 'Clear all' }));
    const compareButtons = screen.getAllByRole('button', { name: /^Compare / });
    await user.click(compareButtons[3]!);
    await user.click(compareButtons[0]!);
    await user.click(await screen.findByRole('button', { name: undoName }));

    const restored = await screen.findByRole('region', { name: 'Vehicle comparison' });
    expect(within(restored).getByText('3 of 3 selected')).toBeInTheDocument();
    await user.click(within(restored).getByRole('button', { name: 'Show compared vehicles' }));
    const items = await within(restored).findAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(
      [ids[3], ids[0], ids[1]].map((id) => expect.stringContaining(String(id)) as unknown),
    );
  });

  it('says so when the comparison is already full again', async () => {
    const user = userEvent.setup();
    renderInApp(page(), { initialCompare: ids.slice(0, 1) });
    const tray = await screen.findByRole('region', { name: 'Vehicle comparison' });
    await user.click(within(tray).getByRole('button', { name: 'Clear all' }));
    const compareButtons = screen.getAllByRole('button', { name: /^Compare / });
    await user.click(compareButtons[1]!);
    await user.click(compareButtons[2]!);
    await user.click(compareButtons[3]!);
    await user.click(await screen.findByRole('button', { name: undoName }));
    const notifications = screen.getByRole('region', { name: 'Notifications' });
    expect(
      await within(notifications).findByText('Comparison is full (3 of 3). Remove a vehicle to add another.'),
    ).toBeInTheDocument();
  });
});
