import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { demoVehicles } from '@/data';
import { deriveVehicleStatus, type StockId } from '@/domain';
import { LookupSource } from '@/test/lookupSource';
import { renderInApp } from '@/test/renderApp';

import { ConnectedVehicleGrid } from '../vehicle-collection';
import { CompareTrayContainer } from './CompareTrayContainer';

const four = demoVehicles.slice(0, 4);
const ids = four.map((vehicle) => vehicle.stockId);
const RESERVED = 'CCD-104312' as StockId;

async function openComparison(initialCompare: readonly StockId[], route = '/') {
  const user = userEvent.setup();
  renderInApp(page(), { initialCompare, route });
  await user.click(await screen.findByRole('button', { name: 'Compare now' }));
  return { user, dialog: await screen.findByRole('dialog', { name: 'Compare vehicles' }) };
}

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

describe('CompareTrayContainer next step', () => {
  it('links each available vehicle to the quote for its stock ID and closes the comparison', async () => {
    const { user, dialog } = await openComparison(ids.slice(0, 2));
    const row = within(dialog).getByRole('row', { name: /^Next step/ });
    const links = within(row).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      ids.slice(0, 2).map((id) => `/quote?stock=${id}`),
    );
    expect(links[0]).toHaveAccessibleName(`Request a quote for 2024 Suzuki Swift Hybrid MZ, ${ids[0]!}`);
    expect(links[0]).toHaveTextContent('Request a quote');
    await user.click(links[0]!);
    expect(screen.getByTestId('location')).toHaveTextContent('/quote?stock=STK165047');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('offers a similar car, not a quote, for a reserved vehicle', async () => {
    const { dialog } = await openComparison([RESERVED]);
    const link = within(within(dialog).getByRole('row', { name: /^Next step/ })).getByRole('link');
    expect(link).toHaveAccessibleName('Find a similar car to 2019 Nissan X-Trail 20Xi, CCD-104312');
    expect(link).toHaveAttribute('href', '/find-a-car?make=Nissan&model=X-Trail&body=suv');
  });

  it('opens a preview from a title and returns focus to that title', async () => {
    const { user, dialog } = await openComparison(ids.slice(0, 2));
    const title = within(dialog).getByRole('button', { name: /STK165047, view details/ });
    await user.click(title);
    const preview = await screen.findByRole('dialog', { name: '2024 Suzuki Swift Hybrid MZ' });
    expect(within(preview).getByRole('link', { name: /^Request a quote for/ })).toBeVisible();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: '2024 Suzuki Swift Hybrid MZ' })).not.toBeInTheDocument();
    });
    expect(screen.getByRole('dialog', { name: 'Compare vehicles' })).toBeVisible();
    await waitFor(() => {
      expect(title).toHaveFocus();
    });
  });
});

describe('CompareTrayContainer emptied comparison', () => {
  it('offers Undo with focus after an emptied comparison is closed, and Undo restores all of it', async () => {
    const { user, dialog } = await openComparison(ids.slice(0, 2));
    for (let left = 2; left > 0; left -= 1) {
      await user.click(within(dialog).getAllByRole('button', { name: /^Remove/ })[0]!);
    }
    expect(within(dialog).getByText('Nothing to compare yet')).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    const undo = await screen.findByRole('button', { name: 'Undo, restore the comparison' });
    await waitFor(() => {
      expect(undo).toHaveFocus();
    });
    await user.keyboard('{Enter}');
    expect(await screen.findByText('2 of 3 selected')).toBeInTheDocument();
  });

  it('says nothing when a comparison that still has vehicles is closed', async () => {
    const { user, dialog } = await openComparison(ids.slice(0, 2));
    await user.click(within(dialog).getAllByRole('button', { name: /^Remove/ })[0]!);
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Compare now' })).toHaveFocus();
    });
    expect(screen.queryByText('Comparison cleared')).not.toBeInTheDocument();
  });
});

describe('CompareTrayContainer when vehicles cannot be loaded', () => {
  const three = ['STK165047', 'CCD-104233', 'CCD-104501'] as unknown as readonly StockId[];

  async function openTray(source: LookupSource) {
    const user = userEvent.setup();
    renderInApp(page(), { initialCompare: three, inventorySource: source });
    const tray = await screen.findByRole('region', { name: 'Vehicle comparison' });
    return { user, tray };
  }

  it('keeps the vehicles that arrived, names the one that failed, and recovers', async () => {
    const source = new LookupSource();
    source.failed = ['CCD-104233'];
    const { user, tray } = await openTray(source);
    // The failure is outside the list, because a phone shows the list only on request.
    expect(await within(tray).findByRole('alert')).toHaveTextContent('1 vehicle could not be loaded.');
    await user.click(within(tray).getByRole('button', { name: 'Show compared vehicles' }));
    const rows = within(tray).getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining('Suzuki Swift') as string,
      'CCD-104233Could not be loaded',
      expect.stringContaining('Toyota Sienta') as string,
    ]);
    source.failed = [];
    await user.click(within(tray).getByRole('button', { name: 'Try again' }));
    await waitFor(() => {
      expect(within(tray).queryByText('Could not be loaded')).not.toBeInTheDocument();
    });
    expect(within(tray).queryByRole('alert')).not.toBeInTheDocument();
    expect(tray).toHaveFocus();
  });

  it('lets the visitor remove a vehicle that is no longer listed', async () => {
    const source = new LookupSource();
    source.missing = ['CCD-104233'];
    const { user, tray } = await openTray(source);
    await user.click(within(tray).getByRole('button', { name: 'Show compared vehicles' }));
    expect(await within(tray).findByText('No longer listed')).toBeVisible();
    expect(within(tray).queryByRole('alert')).not.toBeInTheDocument();
    await user.click(within(tray).getByRole('button', { name: /^Remove \W?CCD-104233\W?$/ }));
    expect(within(tray).getByText('2 of 3 selected')).toBeInTheDocument();
    expect(within(tray).queryByText('No longer listed')).not.toBeInTheDocument();
  });

  it('shows the failure in the comparison, not an empty comparison, and recovers there', async () => {
    const source = new LookupSource();
    source.isDown = true;
    const { user, tray } = await openTray(source);
    await within(tray).findByRole('alert');
    await user.click(within(tray).getByRole('button', { name: 'Compare now' }));
    const dialog = await screen.findByRole('dialog', { name: 'Compare vehicles' });
    expect(within(dialog).getByRole('alert')).toHaveTextContent('3 vehicles could not be loaded.');
    expect(within(dialog).queryByText('Nothing to compare yet')).not.toBeInTheDocument();
    source.isDown = false;
    await user.click(within(dialog).getByRole('button', { name: 'Try again' }));
    const table = await within(dialog).findByRole('region', { name: 'Comparison table' });
    expect(within(table).getAllByRole('columnheader')).toHaveLength(3);
    // The pressed button is gone: the dialog takes the focus back, one frame later.
    await waitFor(() => {
      expect(dialog).toHaveFocus();
    });
  });

  it('compares the vehicles that arrived and lists the others with a way to remove them', async () => {
    const source = new LookupSource();
    source.failed = ['CCD-104233'];
    source.missing = ['CCD-104501'];
    const { user, tray } = await openTray(source);
    await within(tray).findByRole('alert');
    await user.click(within(tray).getByRole('button', { name: 'Compare now' }));
    const dialog = await screen.findByRole('dialog', { name: 'Compare vehicles' });
    expect(within(dialog).getAllByRole('columnheader')).toHaveLength(1);
    expect(within(dialog).getByText('Could not be loaded').closest('li')).toHaveTextContent('CCD-104233');
    expect(within(dialog).getByText('No longer listed').closest('li')).toHaveTextContent('CCD-104501');
    await user.click(within(dialog).getByRole('button', { name: /^Remove \W?CCD-104501\W?$/ }));
    expect(within(dialog).queryByText('No longer listed')).not.toBeInTheDocument();
    expect(dialog).toHaveFocus();
  });

  it('says that the comparison is loading while nothing has arrived', async () => {
    const source = new LookupSource();
    source.isStuck = true;
    const { user, tray } = await openTray(source);
    await user.click(within(tray).getByRole('button', { name: 'Compare now' }));
    const dialog = await screen.findByRole('dialog', { name: 'Compare vehicles' });
    expect(within(dialog).getByRole('status', { name: 'Loading vehicles' })).toBeInTheDocument();
    expect(within(dialog).queryByText('Nothing to compare yet')).not.toBeInTheDocument();
  });

  it('keeps the other rows and the focus in the tray when a vehicle is removed while others failed', async () => {
    const source = new LookupSource({ simulation: { latencyMs: 20 } });
    source.isDown = true;
    const { user, tray } = await openTray(source);
    await within(tray).findByRole('alert');
    await user.click(within(tray).getByRole('button', { name: 'Show compared vehicles' }));
    await user.click(within(tray).getByRole('button', { name: /^Remove \W?STK165047\W?$/ }));
    expect(within(tray).getAllByRole('listitem')).toHaveLength(2);
    expect(within(tray).getByRole('alert')).toHaveTextContent('2 vehicles could not be loaded.');
    expect(within(tray).getByRole('button', { name: /^Remove \W?CCD-104233\W?$/ })).toHaveFocus();
    await waitFor(() => {
      expect(within(tray).queryByRole('button', { name: /Loading/ })).not.toBeInTheDocument();
    });
    expect(within(tray).getByRole('button', { name: /^Remove \W?CCD-104233\W?$/ })).toHaveFocus();
  });

  it('writes the message again when the retry fails too, so it is announced again', async () => {
    const source = new LookupSource();
    source.isDown = true;
    const { user, tray } = await openTray(source);
    await within(tray).findByRole('alert');
    const text = '3 vehicles could not be loaded.';
    const first = within(tray).getByText(text);
    await user.click(within(tray).getByRole('button', { name: 'Try again' }));
    await waitFor(() => {
      expect(within(tray).getByText(text)).not.toBe(first);
    });
    expect(within(tray).getByRole('button', { name: 'Try again' })).toHaveFocus();
  });
});

describe('the Availability row', () => {
  const inStock = demoVehicles.filter((vehicle) => vehicle.availability === 'inStock');
  const discounted = inStock.find((vehicle) => deriveVehicleStatus(vehicle) === 'priceReduced')!;
  const newArrival = inStock.find((vehicle) => deriveVehicleStatus(vehicle) === 'newArrival')!;

  it('says whether each vehicle can be bought, not that it is new or reduced', async () => {
    const { dialog } = await openComparison([discounted.stockId, newArrival.stockId, RESERVED]);
    const row = await within(dialog).findByRole('row', { name: /^Availability/ });
    expect(
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    ).toEqual(['In stock', 'In stock', 'Reserved']);
  });
});
