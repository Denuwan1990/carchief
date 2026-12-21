import type { Meta, StoryObj } from '@storybook/react-vite';

import { VehicleStatusBadge } from './VehicleStatusBadge';

const meta = {
  title: 'Automotive/VehicleStatusBadge',
  component: VehicleStatusBadge,
  tags: ['autodocs'],
  args: { status: 'inStock', label: 'In stock' },
  parameters: {
    docs: {
      description: {
        component:
          'Availability status derived from the vehicle (precedence: no longer available, reserved, price reduced, new arrival, in stock). Uses the availability colour roles with an icon and text, so status is never conveyed by colour alone.',
      },
    },
  },
} satisfies Meta<typeof VehicleStatusBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AllStatuses: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
      <VehicleStatusBadge status="inStock" label="In stock" />
      <VehicleStatusBadge status="newArrival" label="New arrival" />
      <VehicleStatusBadge status="priceReduced" label="Price reduced" />
      <VehicleStatusBadge status="reserved" label="Reserved" />
      <VehicleStatusBadge status="unavailable" label="No longer available" />
    </div>
  ),
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: { status: 'reserved', label: 'محجوزة' },
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
};
