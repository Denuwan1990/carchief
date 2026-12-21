import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { demoVehicles } from '@/data';
import type { StockId } from '@/domain';

import { AppProviders } from './AppProviders';
import { AppRoutes } from './AppRoutes';

interface PageArgs {
  readonly route: string;
  /** Vehicles already in the comparison (stories never read or write session storage). */
  readonly initialCompare?: readonly StockId[] | undefined;
}

/** The whole application on an in-memory route, with the same providers as the app. */
function Page({ route, initialCompare }: PageArgs) {
  return (
    <MemoryRouter initialEntries={[route]}>
      <AppProviders initialCompare={initialCompare}>
        <AppRoutes />
      </AppProviders>
    </MemoryRouter>
  );
}

const meta = {
  title: 'Pages/Homepage',
  component: Page,
  args: { route: '/' },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The homepage composed from the section components: announcement bar, header, hero with the joined search, Latest arrivals, sourcing prompt, Explore vehicles, Premium Collection, Recommended vehicles, How it works, shipping, Why choose CarChief, About, footer and the compare tray. Data is synthetic demonstration stock. Use the toolbar to switch language (Arabic is right to left), currency and motion.',
      },
    },
  },
} satisfies Meta<typeof Page>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Find vehicles from Japan' }),
    ).toBeInTheDocument();
    await expect(page.getByRole('search', { name: 'Search vehicles' })).toBeInTheDocument();
  },
};

export const Arabic: Story = { globals: { locale: 'ar' } };

export const Reflow320: Story = { globals: { viewport: { value: 'reflow320' } } };

export const SearchResults: Story = {
  args: { route: '/?q=STK165047' },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(await page.findByText('1 vehicle matches')).toBeInTheDocument();
  },
};

export const NoResults: Story = {
  args: { route: '/?q=zzzz' },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(await page.findByText('No vehicles match your search')).toBeInTheDocument();
  },
};

export const InterimPage: Story = { args: { route: '/info/request-quote' } };

export const CompareClearAndUndo: Story = {
  args: { initialCompare: demoVehicles.slice(0, 3).map((vehicle) => vehicle.stockId) },
  parameters: {
    docs: {
      description: {
        story:
          '"Clear all" empties the comparison and shows a toast with Undo. Focus moves to Undo because the tray that held it is gone; Undo restores the vehicles (keeping any compared since, within three) and focus returns to the tray.',
      },
    },
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement.ownerDocument.body);
    const tray = await page.findByRole('region', { name: 'Vehicle comparison' });
    await userEvent.click(within(tray).getByRole('button', { name: 'Clear all' }));
    const undo = await page.findByRole('button', { name: 'Undo, restore the comparison' });
    await waitFor(() => expect(undo).toHaveFocus());
    await userEvent.click(undo);
    const restored = await page.findByRole('region', { name: 'Vehicle comparison' });
    await expect(within(restored).getByText('3 of 3 selected')).toBeInTheDocument();
  },
};

/** Phones show four vehicles per collection first; "Show more" reveals the rest and moves focus to the first new card. */
export const PhoneShowMore: Story = { globals: { viewport: { value: 'phone390' } } };
