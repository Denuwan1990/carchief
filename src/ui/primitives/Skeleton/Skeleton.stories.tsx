import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { Skeleton } from './Skeleton';

const meta = {
  title: 'Primitives/Skeleton',
  component: Skeleton,
  tags: ['autodocs'],
  args: { shape: 'block', ratio: '4 / 3' },
  argTypes: { shape: { control: 'inline-radio', options: ['block', 'text', 'circle'] } },
  decorators: [
    (Story) => (
      <div style={{ maxInlineSize: 360 }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component: [
          'Decorative loading placeholder that keeps the layout stable while content loads (no layout shift).',
          '',
          '**Use** for vehicle cards, images and text while data loads. **Do not use** for content that loads instantly or for progress of a user action (use a pending button or progress indicator).',
          '',
          '**Accessibility.** Every skeleton is `aria-hidden="true"`. The loading state is announced by the parent, not the skeleton: mark the loading region `aria-busy="true"` and put a short polite status message (for example "Loading vehicles") in a live region, then replace both with the content.',
          '',
          '**Motion.** A slow shimmer moves with the reading direction. Under reduced motion (system setting or the Storybook Motion toolbar) it becomes a static block.',
          '',
          '**Sizing.** `inlineSize` and `blockSize` take CSS lengths; `ratio` takes an aspect ratio such as `4 / 3` for vehicle photos.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Block: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('[data-shape="block"]')).toHaveAttribute('aria-hidden', 'true');
  },
};

export const Shapes: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      <Skeleton shape="block" ratio="16 / 9" />
      <Skeleton shape="text" inlineSize="70%" />
      <Skeleton shape="text" inlineSize="40%" />
      <Skeleton shape="circle" inlineSize="48px" />
    </div>
  ),
};

export const LoadingCardPlaceholder: Story = {
  render: () => (
    <section aria-labelledby="loading-heading" aria-busy="true">
      <h2 id="loading-heading">Latest stock</h2>
      <p role="status" className="cc-visually-hidden">
        Loading vehicles
      </p>
      <div style={{ display: 'grid', gap: 12, marginBlockStart: 16 }}>
        <Skeleton shape="block" ratio="4 / 3" />
        <Skeleton shape="text" inlineSize="80%" blockSize="1.25rem" />
        <Skeleton shape="text" inlineSize="45%" />
        <div style={{ display: 'flex', gap: 8 }}>
          <Skeleton shape="text" inlineSize="64px" blockSize="1.5rem" />
          <Skeleton shape="text" inlineSize="64px" blockSize="1.5rem" />
        </div>
        <Skeleton shape="text" inlineSize="35%" blockSize="1.75rem" />
      </div>
    </section>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('status')).toHaveTextContent('Loading vehicles');
    await expect(canvas.getByRole('region', { name: 'Latest stock' })).toHaveAttribute('aria-busy', 'true');
  },
};

export const ReducedMotion: Story = {
  globals: { motion: 'reduce' },
  render: () => (
    <div style={{ display: 'grid', gap: 12 }}>
      <Skeleton shape="block" ratio="4 / 3" />
      <Skeleton shape="text" inlineSize="60%" />
    </div>
  ),
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  render: () => (
    <div style={{ display: 'grid', gap: 12 }}>
      <Skeleton shape="block" ratio="4 / 3" />
      <Skeleton shape="text" inlineSize="70%" />
      <Skeleton shape="text" inlineSize="40%" />
    </div>
  ),
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  render: () => (
    <div style={{ display: 'grid', gap: 12 }}>
      <Skeleton shape="block" ratio="4 / 3" />
      <Skeleton shape="text" inlineSize="90%" />
      <Skeleton shape="text" inlineSize="50%" />
    </div>
  ),
};
