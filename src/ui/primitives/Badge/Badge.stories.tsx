import type { Meta, StoryObj } from '@storybook/react-vite';
import { CircleAlert, CircleCheck, Clock, Info, Sparkles, Tag } from 'lucide-react';
import { expect, within } from 'storybook/test';

import { Surface } from '../Surface';
import { Badge } from './Badge';

const meta = {
  title: 'Primitives/Badge',
  component: Badge,
  tags: ['autodocs'],
  args: { children: 'In stock', tone: 'success', icon: CircleCheck },
  argTypes: {
    tone: { control: 'select', options: ['neutral', 'info', 'success', 'warning', 'error', 'brand'] },
  },
  parameters: {
    docs: {
      description: {
        component: [
          'Small, non-interactive status label: availability, price changes and short vehicle attributes.',
          '',
          '**Use** for short states such as "In stock", "Reserved", "Price reduced" or "New arrival". **Do not use** for actions (use a button), removable filters (use a chip) or long messages (use an alert).',
          '',
          '**Accessibility.** The text always carries the meaning; tone colour and the optional icon are supporting cues only, and the icon is decorative. Tones use the status token pairs, which meet 4.5:1 text contrast. A badge is plain text in a `<span>`: if it must be announced when it changes, the parent owns the live region.',
          '',
          '**Surfaces.** Status tones bring their own light background, so they read on white, navy and photography. `brand` is red text on a white chip with a red outline.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('In stock')).toBeVisible();
  },
};

export const Tones: Story = {
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
      <Badge tone="neutral">Right-hand drive</Badge>
      <Badge tone="info" icon={Tag}>
        Price reduced
      </Badge>
      <Badge tone="success" icon={CircleCheck}>
        In stock
      </Badge>
      <Badge tone="warning" icon={Clock}>
        Reserved
      </Badge>
      <Badge tone="error" icon={CircleAlert}>
        Sold
      </Badge>
      <Badge tone="brand" icon={Sparkles}>
        New arrival
      </Badge>
    </div>
  ),
};

export const WithoutIcon: Story = {
  render: () => <Badge tone="neutral">Hybrid</Badge>,
};

export const LongLabel: Story = {
  args: { tone: 'info', icon: Info, children: 'Shipping estimate available for Hambantota and Colombo' },
  render: (args) => (
    <div style={{ maxInlineSize: 220 }}>
      <Badge {...args} />
    </div>
  ),
};

export const OnDarkSurface: Story = {
  render: () => (
    <Surface tone="dark">
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, padding: 24 }}>
        <Badge tone="success" icon={CircleCheck}>
          In stock
        </Badge>
        <Badge tone="warning" icon={Clock}>
          Reserved
        </Badge>
        <Badge tone="brand" icon={Sparkles}>
          New arrival
        </Badge>
      </div>
    </Surface>
  ),
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
      <Badge tone="success" icon={CircleCheck}>
        متوفر
      </Badge>
      <Badge tone="warning" icon={Clock}>
        محجوز
      </Badge>
      <Badge tone="brand" icon={Sparkles}>
        وصل حديثاً
      </Badge>
    </div>
  ),
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  render: () => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
      <Badge tone="success" icon={CircleCheck}>
        In stock
      </Badge>
      <Badge tone="info" icon={Tag}>
        Price reduced by 5% this week
      </Badge>
      <Badge tone="neutral">Automatic</Badge>
    </div>
  ),
};
