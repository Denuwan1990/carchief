import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowRight, Heart, Ship } from 'lucide-react';
import { expect, within } from 'storybook/test';

import { Icon } from './Icon';

const row = { display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'center' } as const;

const meta = {
  title: 'Primitives/Icon',
  component: Icon,
  tags: ['autodocs'],
  args: { icon: Ship },
  argTypes: {
    icon: { control: false },
    size: { control: 'inline-radio', options: [16, 20, 24, 32] },
  },
  parameters: {
    docs: {
      description: {
        component: [
          'An outline icon from Lucide at one of four sizes. It takes the text colour, so it follows the surface it stands on.',
          '',
          '**Accessibility.** Decorative and hidden by default, because text beside it says the same. Set `label` only when the icon stands alone and carries meaning.',
          '',
          '**Right to left.** `mirrorInRtl` turns arrows and chevrons. Do not mirror objects such as a ship or a heart.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Decorative: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole('img')).not.toBeInTheDocument();
  },
};

export const Labelled: Story = {
  args: { label: 'Shipping available' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('img', { name: 'Shipping available' })).toBeVisible();
  },
};

const sizes = () => (
  <div style={row}>
    <Icon icon={Heart} size={16} />
    <Icon icon={Heart} size={20} />
    <Icon icon={Heart} size={24} />
    <Icon icon={Heart} size={32} />
  </div>
);

export const Sizes: Story = { render: sizes };

/** The arrow points to the start of the next step, so it turns; the ship does not. */
export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  render: () => (
    <div style={row}>
      <Icon icon={ArrowRight} mirrorInRtl />
      <Icon icon={Ship} />
    </div>
  ),
};

export const Reflow320: Story = {
  render: sizes,
  globals: { viewport: { value: 'reflow320' } },
  play: async () => {
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
