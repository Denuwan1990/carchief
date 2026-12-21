import type { Meta, StoryObj } from '@storybook/react-vite';

import { DemoLabel } from './DemoLabel';

const meta = {
  title: 'Automotive/DemoLabel',
  component: DemoLabel,
  tags: ['autodocs'],
  args: { children: 'Demonstration price' },
  parameters: {
    docs: {
      description: {
        component:
          'Marks synthetic prices, availability and shipping estimates in this demonstration build so they are never mistaken for live stock or real quotations.',
      },
    },
  },
} satisfies Meta<typeof DemoLabel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const RightToLeft: Story = { globals: { locale: 'ar' }, args: { children: 'سعر توضيحي' } };

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
};
