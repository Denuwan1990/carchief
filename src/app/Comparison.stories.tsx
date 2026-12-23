import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';

import type { StockId } from '@/domain';
import { CompareTrayContainer } from '@/features/compare-tray';
import { LocalInventorySource, type InventorySource } from '@/services';

import { AppProviders } from './AppProviders';

interface ComparisonArgs {
  /** Stock IDs compared at the start. */
  readonly compared: readonly string[];
  readonly inventorySource?: InventorySource | undefined;
}

function Comparison({ compared, inventorySource }: ComparisonArgs) {
  return (
    <MemoryRouter>
      <AppProviders initialCompare={compared as readonly StockId[]} inventorySource={inventorySource}>
        <CompareTrayContainer />
      </AppProviders>
    </MemoryRouter>
  );
}

/** One compared vehicle cannot be loaded, and one is not listed any more. */
class PartlyLoadedSource extends LocalInventorySource {
  override async getByStockIds(stockIds: readonly StockId[], signal?: AbortSignal) {
    const { vehicles } = await super.getByStockIds(stockIds, signal);
    const isOneOf = (ids: readonly string[]) => stockIds.filter((id) => ids.includes(id));
    const failed = isOneOf(['CCD-104312']);
    const missing = isOneOf(['CCD-104610']);
    const gone = [...failed, ...missing];
    return { vehicles: vehicles.filter((vehicle) => !gone.includes(vehicle.stockId)), missing, failed };
  }
}

const partlyLoaded = { inventorySource: new PartlyLoadedSource() };

const meta = {
  title: 'Patterns/Vehicle comparison',
  component: Comparison,
  args: { compared: ['STK165047', 'CCD-104312', 'CCD-104610'] },
  parameters: {
    layout: 'fullscreen',
    docs: {
      story: { inline: false, height: '720px' },
      description: {
        component:
          'The compare tray and its dialog. The first row of the table is the next step: **Request a quote** for a vehicle in stock, **Find a similar car** for a reserved or unavailable one. A title opens the vehicle preview on top, and Escape closes one layer at a time. Closing a comparison that was emptied offers **Undo** with focus on it. Links and buttons name the vehicle and its stock ID.',
      },
    },
  },
} satisfies Meta<typeof Comparison>;

export default meta;
type Story = StoryObj<typeof meta>;

async function openComparison() {
  await userEvent.click(await screen.findByRole('button', { name: 'Compare now' }));
  return screen.findByRole('dialog', { name: 'Compare vehicles' });
}

export const AvailableAndReserved: Story = {
  play: async () => {
    const dialog = await openComparison();
    await expect(within(dialog).getAllByRole('link', { name: /^Request a quote for/ })).toHaveLength(2);
    await expect(
      within(dialog).getByRole('link', {
        name: 'Find a similar car to 2019 Nissan X-Trail 20Xi, CCD-104312',
      }),
    ).toBeInTheDocument();
  },
};

export const PreviewOnTop: Story = {
  play: async () => {
    await openComparison();
    await userEvent.click(screen.getByRole('button', { name: /STK165047, view details/ }));
    await expect(
      await screen.findByRole('dialog', { name: '2024 Suzuki Swift Hybrid MZ' }),
    ).toBeInTheDocument();
  },
};

export const EmptiedAndClosed: Story = {
  args: { compared: ['STK165047'] },
  play: async () => {
    const dialog = await openComparison();
    await userEvent.click(within(dialog).getByRole('button', { name: /^Remove/ }));
    await expect(within(dialog).getByText('Nothing to compare yet')).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Undo, restore the comparison' })).toHaveFocus(),
    );
  },
};

/** One vehicle failed and one is not listed any more. The one that arrived stays, and each row can be removed. */
export const PartlyLoaded: Story = {
  globals: { viewport: { value: 'desktop1440' } },
  args: partlyLoaded,
  play: async () => {
    const tray = await screen.findByRole('region', { name: 'Vehicle comparison' });
    await expect(await within(tray).findByRole('alert')).toHaveTextContent('1 vehicle could not be loaded.');
    await expect(within(tray).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    // The message is the first row at every width; the tray keeps its usual rows below it.
    const { bottom } = within(tray).getByRole('alert').getBoundingClientRect();
    for (const row of [
      within(tray).getByText('3 of 3 selected'),
      within(tray).getByRole('button', { name: 'Compare now' }),
    ])
      await expect(row.getBoundingClientRect().top).toBeGreaterThanOrEqual(bottom);
  },
};

/** The same in the comparison: a table for the vehicle that arrived, and the other two by name. */
export const PartlyLoadedComparison: Story = {
  args: partlyLoaded,
  play: async () => {
    await within(await screen.findByRole('region', { name: 'Vehicle comparison' })).findByRole('alert');
    const dialog = await openComparison();
    await expect(within(dialog).getAllByRole('columnheader')).toHaveLength(1);
    await expect(within(dialog).getByText('No longer listed')).toBeInTheDocument();
  },
};

export const ArabicPartlyLoaded: Story = { args: partlyLoaded, globals: { locale: 'ar' } };
