import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { expect, screen, userEvent, within } from 'storybook/test';

import type { StockId } from '@/domain';
import { LocalInventorySource, type InventorySource } from '@/services';

import { AppProviders } from './AppProviders';
import { AppRoutes } from './AppRoutes';

interface SavedArgs {
  /** Stock IDs saved at the start. */
  readonly saved: readonly string[];
  readonly inventorySource?: InventorySource | undefined;
}

function SavedVehicles({ saved, inventorySource }: SavedArgs) {
  return (
    <MemoryRouter initialEntries={['/guides/shipping']}>
      <AppProviders initialSaved={saved as readonly StockId[]} inventorySource={inventorySource}>
        <AppRoutes />
      </AppProviders>
    </MemoryRouter>
  );
}

const meta = {
  title: 'Patterns/Saved vehicles',
  component: SavedVehicles,
  args: { saved: ['STK165047', 'CCD-104312'] },
  parameters: {
    layout: 'fullscreen',
    docs: {
      story: { inline: false, height: '480px' },
      description: {
        component:
          'The saved vehicles in the header. Each row keeps its stock ID, also when the vehicle **could not be loaded** (with Try again) or is **no longer listed**. The list says that it is empty only when nothing is saved.',
      },
    },
  },
} satisfies Meta<typeof SavedVehicles>;

export default meta;
type Story = StoryObj<typeof meta>;

async function openSaved() {
  await userEvent.click(await screen.findByRole('button', { name: /^Saved, / }));
  return screen.findByRole('region', { name: 'Saved vehicles' });
}

export const Loaded: Story = {
  play: async () => {
    const panel = await openSaved();
    await expect(
      await within(panel).findByRole('button', { name: /STK165047, view details/ }),
    ).toBeInTheDocument();
  },
};

/** The service is down: the visitor sees what is saved, what went wrong and what to do. */
export const NotLoaded: Story = {
  args: {
    inventorySource: new LocalInventorySource({
      simulation: { failures: Infinity, failOperations: ['getByStockIds'] },
    }),
  },
  play: async () => {
    const panel = await openSaved();
    await expect(await within(panel).findByRole('alert')).toHaveTextContent(
      '2 vehicles could not be loaded.',
    );
    await expect(within(panel).getByText('STK165047')).toBeInTheDocument();
  },
};

export const NoLongerListed: Story = {
  args: { saved: ['STK165047', 'STK999999'] },
  play: async () => {
    const panel = await openSaved();
    await expect(await within(panel).findByText('No longer listed')).toBeInTheDocument();
  },
};
