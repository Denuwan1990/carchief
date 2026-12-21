import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { CardGrid, CardGridItem } from './CardGrid';

interface SampleVehicle {
  readonly stockId: string;
  readonly title: string;
  readonly price: string;
  readonly note?: string;
}

const vehicles: readonly SampleVehicle[] = [
  { stockId: 'STK165047', title: '2024 Suzuki Swift Hybrid', price: 'USD 14,900' },
  {
    stockId: 'STK165112',
    title: '2021 Toyota Land Cruiser Prado TX',
    price: 'USD 48,500',
    note: 'Diesel, 7 seats, sunroof, ready to ship to Mombasa or Durban',
  },
  { stockId: 'STK164980', title: '2019 Honda Vezel Hybrid Z', price: 'USD 16,200' },
  { stockId: 'STK165203', title: '2022 Toyota Aqua G', price: 'USD 12,750' },
  { stockId: 'STK165318', title: '2020 Nissan X-Trail 20Xi', price: 'USD 19,400' },
  { stockId: 'STK165401', title: '2023 Toyota Yaris Cross Hybrid', price: 'USD 21,300' },
];

/** Stand-in card for documentation; the real VehicleCard lives in the automotive layer. */
function SampleCard({ vehicle }: { readonly vehicle: SampleVehicle }) {
  return (
    <article
      style={{
        display: 'grid',
        alignContent: 'start',
        gap: 4,
        padding: 16,
        border: '1px solid var(--cc-color-border-decorative)',
        borderRadius: 'var(--cc-radius-card)',
        background: 'var(--cc-color-surface-raised)',
      }}
    >
      <h3 style={{ fontSize: 'var(--cc-type-vehicle-title-size)' }}>{vehicle.title}</h3>
      <p>
        Stock ID <bdi dir="ltr">{vehicle.stockId}</bdi>
      </p>
      {vehicle.note !== undefined && <p>{vehicle.note}</p>}
      <p style={{ fontWeight: 700 }}>{vehicle.price}</p>
    </article>
  );
}

const items = vehicles.map((vehicle) => (
  <CardGridItem key={vehicle.stockId}>
    <SampleCard vehicle={vehicle} />
  </CardGridItem>
));

const meta = {
  title: 'Composites/CardGrid',
  component: CardGrid,
  tags: ['autodocs'],
  args: { label: 'Featured vehicles', children: items },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: [
          'A responsive list of cards. `CardGrid` renders a `<ul>` and each `CardGridItem` an `<li>`, so screen readers announce the number of vehicles.',
          '',
          '**Use** for vehicle results, featured stock and premium collections. Name the list with `labelledBy` (the id of the visible section heading, preferred) or `label`; one of the two is required by the type. **Do not** nest interactive grids or use it for a single card.',
          '',
          '**Keyboard.** The list is not a composite widget; Tab moves through the links and buttons inside each card in reading order.',
          '',
          '**Accessibility.** List semantics give the count and position. `isBusy` sets `aria-busy` while results refresh, so screen readers wait for the final list; announce the new count with `LiveRegion`. Known limit: Safari can drop list semantics when `list-style: none` is set and the list is not inside a `nav`; this needs a manual VoiceOver check.',
          '',
          '**Responsive.** One column below 48em, two from 48em, three from 64em and four from 80em, following the `--cc-layout-cards-per-row` token, with the layout gutter between cards. Cards in a row stretch to the same height.',
        ].join('\n'),
      },
    },
  },
  decorators: [
    (Story) => (
      <div style={{ padding: 'var(--cc-layout-page-margin)' }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CardGrid>;

export default meta;
// The labelling union (label or labelledBy) is typed per story from the component itself.
type Story = StoryObj<typeof CardGrid>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole('list', { name: 'Featured vehicles' });
    await expect(within(list).getAllByRole('listitem')).toHaveLength(6);
  },
};

export const LabelledByHeading: Story = {
  render: (args) => (
    <section aria-labelledby="new-arrivals">
      <h2 id="new-arrivals" style={{ marginBlockEnd: 16 }}>
        New arrivals
      </h2>
      <CardGrid labelledBy="new-arrivals">{args.children}</CardGrid>
    </section>
  ),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('list', { name: 'New arrivals' })).toBeInTheDocument();
  },
};

export const Busy: Story = {
  args: { label: 'Search results', isBusy: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('list')).toHaveAttribute('aria-busy', 'true');
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    label: 'مركبات مميزة',
    children: [
      { stockId: 'STK165047', title: 'سوزوكي سويفت هايبرد 2024', price: 'USD 14,900' },
      { stockId: 'STK165112', title: 'تويوتا لاند كروزر برادو TX 2021', price: 'USD 48,500' },
      { stockId: 'STK164980', title: 'هوندا فيزل هايبرد Z 2019', price: 'USD 16,200' },
    ].map((vehicle) => (
      <CardGridItem key={vehicle.stockId}>
        <SampleCard vehicle={vehicle} />
      </CardGridItem>
    )),
  },
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole('list', { name: 'مركبات مميزة' });
    await expect(within(list).getAllByRole('listitem')).toHaveLength(3);
  },
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
};
