import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import type { StockId } from '@/domain';

import { arabicCardText, englishCardText, sampleVehicle, withOverrides } from '../sampleData';
import { VehicleCard, type VehicleCardText } from '../VehicleCard';
import { VehicleGrid } from './VehicleGrid';

const vehicles = [
  sampleVehicle,
  withOverrides({
    stockId: 'CCD-104501' as StockId,
    make: 'Toyota',
    model: 'Sienta',
    variant: 'G',
    year: 2021,
  }),
  withOverrides({
    stockId: 'CCD-104502' as StockId,
    make: 'Toyota',
    model: 'Sienta',
    variant: 'G',
    year: 2021,
  }),
  withOverrides({
    stockId: 'CCD-104420' as StockId,
    make: 'Mazda',
    model: 'CX-5',
    variant: '25S',
    year: 2023,
  }),
];

const nothing = () => undefined;
const cardWith = (text: VehicleCardText) =>
  function Card(vehicle: (typeof vehicles)[number]) {
    return (
      <VehicleCard
        vehicle={vehicle}
        text={text}
        isSaved={false}
        isCompared={false}
        onToggleSave={nothing}
        onToggleCompare={nothing}
        onNotify={nothing}
      />
    );
  };

const meta = {
  title: 'Automotive/VehicleGrid',
  component: VehicleGrid,
  tags: ['autodocs'],
  args: {
    label: 'Latest arrivals',
    vehicles,
    renderCard: cardWith(englishCardText),
    loadingLabel: 'Loading vehicles',
  },
  argTypes: { renderCard: { control: false }, vehicles: { control: false } },
  parameters: {
    docs: {
      description: {
        component: [
          'A named list of vehicle cards, one to four per row by the room it has. The caller renders each card, so the grid knows nothing about saving or comparing.',
          '',
          '**Identity.** Cards are keyed by stock ID. The two "2021 Toyota Sienta G" here are different vehicles.',
          '',
          '**Loading.** `isLoading` shows placeholders with the proportions of the card and announces `loadingLabel` once.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof VehicleGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const list = within(canvasElement).getByRole('list', { name: 'Latest arrivals' });
    await expect(within(list).getAllByRole('article')).toHaveLength(4);
  },
};

export const Loading: Story = {
  args: { vehicles: [], isLoading: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('status')).toHaveTextContent('Loading vehicles');
  },
};

export const RightToLeft: Story = {
  args: {
    label: 'أحدث الوافدات',
    renderCard: cardWith(arabicCardText),
    loadingLabel: 'جارٍ تحميل المركبات',
  },
  globals: { locale: 'ar' },
};

export const Reflow320: Story = {
  globals: { viewport: { value: 'reflow320' } },
  play: async () => {
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
