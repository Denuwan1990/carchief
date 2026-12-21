import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { Surface } from '@/ui';

import { VehiclePrice } from './VehiclePrice';

const meta = {
  title: 'Automotive/VehiclePrice',
  component: VehiclePrice,
  tags: ['autodocs'],
  args: { price: { kind: 'amount', amount: 'USD 14,900' }, note: 'Demonstration price' },
  parameters: {
    docs: {
      description: {
        component:
          'Shows a price that the application has already formatted for the reader\'s language and currency. The domain decides the kind: a known amount, a discount (previous price struck through and announced with its label, plus the saving) or a message such as "Price on request". A price is never displayed as 0. Amounts are left-to-right isolates so they keep their order in Arabic. The demonstration note marks synthetic prices.',
      },
    },
  },
} satisfies Meta<typeof VehiclePrice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Known: Story = {};

export const Discounted: Story = {
  args: {
    price: {
      kind: 'discounted',
      amount: 'USD 52,800',
      previous: 'USD 55,500',
      previousLabel: 'Previous price',
      saving: 'Save USD 2,700',
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Previous price')).toBeInTheDocument();
  },
};

export const OnRequest: Story = { args: { price: { kind: 'message', text: 'Price on request' } } };

export const OtherCurrencyAndLanguage: Story = {
  globals: { locale: 'fr' },
  args: { price: { kind: 'amount', amount: '13 700 EUR' }, note: 'Prix de démonstration' },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    price: {
      kind: 'discounted',
      amount: 'USD 52,800',
      previous: 'USD 55,500',
      previousLabel: 'السعر السابق',
      saving: 'وفّر USD 2,700',
    },
    note: 'سعر توضيحي',
  },
};

export const OnDarkSurface: Story = {
  args: {
    price: {
      kind: 'discounted',
      amount: 'USD 44,700',
      previous: 'USD 46,900',
      previousLabel: 'Previous price',
      saving: 'Save USD 2,200',
    },
  },
  decorators: [
    (Story) => (
      <Surface tone="dark">
        <div style={{ padding: 24 }}>
          <Story />
        </div>
      </Surface>
    ),
  ],
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
};
