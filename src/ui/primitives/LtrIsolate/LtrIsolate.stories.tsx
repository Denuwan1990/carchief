import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { LtrIsolate } from './LtrIsolate';

const meta = {
  title: 'Primitives/LtrIsolate',
  component: LtrIsolate,
  tags: ['autodocs'],
  args: { children: '+94 77 123 4567' },
  parameters: {
    docs: {
      description: {
        component:
          'Keeps a left-to-right fragment (stock ID, price, email address, phone number) in its own order inside right-to-left text. Without it the plus sign of a phone number moves to the wrong end. In left-to-right text it changes nothing. Renders `<bdi dir="ltr">`, so screen readers and copy and paste get plain text.',
      },
    },
  },
} satisfies Meta<typeof LtrIsolate>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  render: (args) => (
    <p>
      الهاتف: <LtrIsolate {...args} />
    </p>
  ),
  play: async ({ canvasElement }) => {
    const fragment = within(canvasElement).getByText('+94 77 123 4567');
    await expect(getComputedStyle(fragment).direction).toBe('ltr');
    await expect(getComputedStyle(fragment.closest('p') ?? fragment).direction).toBe('rtl');
  },
};

export const Reflow320: Story = {
  ...RightToLeft,
  globals: { locale: 'ar', viewport: { value: 'reflow320' } },
};
