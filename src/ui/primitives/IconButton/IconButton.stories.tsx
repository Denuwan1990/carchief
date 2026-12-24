import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChevronRight, Heart, Share2, X } from 'lucide-react';
import { useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import { Surface } from '../Surface';
import { IconButton } from './IconButton';

const row = { display: 'flex', flexWrap: 'wrap', gap: 16, padding: 16 } as const;

const meta = {
  title: 'Primitives/IconButton',
  component: IconButton,
  tags: ['autodocs'],
  args: { icon: X, label: 'Close', onPress: fn() },
  argTypes: { icon: { control: false }, pressedIcon: { control: false } },
  parameters: {
    docs: {
      description: {
        component: [
          'A square action that shows only an icon. `label` is required and is the whole accessible name, so say what it acts on when several look the same ("Save 2024 Suzuki Swift Hybrid MZ, STK165047").',
          '',
          '**Use** `ghost` in toolbars and dialogs, `solid` when the control needs an edge, `onPhoto` over photography. **Do not** use an icon alone for the main action of a view: use Button with a visible label.',
          '',
          '**Toggle.** `isPressed` exposes `aria-pressed`; keep the name constant and change the glyph with `pressedIcon` or the filled style.',
          '',
          '**Target.** 44 px, or 40 px from 768 px with `size="sm"`. `mirrorInRtl` turns arrows and chevrons in right-to-left text.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof IconButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Close' });
    await userEvent.click(button);
    await userEvent.keyboard('{Enter}');
    await expect(args.onPress).toHaveBeenCalledTimes(2);
  },
};

export const VariantsAndSizes: Story = {
  render: () => (
    <div style={row}>
      <IconButton icon={Share2} label="Share, ghost" />
      <IconButton icon={Share2} label="Share, solid" variant="solid" />
      <IconButton icon={Share2} label="Share, on a photo" variant="onPhoto" />
      <IconButton icon={Share2} label="Share, small" variant="solid" size="sm" />
      <IconButton icon={Share2} label="Share, disabled" variant="solid" isDisabled />
    </div>
  ),
};

export const Toggle: Story = {
  render: function SaveToggle() {
    const [isSaved, setIsSaved] = useState(false);
    return (
      <IconButton
        icon={Heart}
        label="Save 2024 Suzuki Swift Hybrid MZ, STK165047"
        isPressed={isSaved}
        onPress={() => {
          setIsSaved((saved) => !saved);
        }}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: /^Save 2024 Suzuki Swift/ });
    await expect(button).toHaveAttribute('aria-pressed', 'false');
    await userEvent.click(button);
    await expect(button).toHaveAttribute('aria-pressed', 'true');
  },
};

/** `ghost` and `onPhoto` work on a dark surface. `solid` does not: its white backing hides the white glyph. */
export const OnDarkSurface: Story = {
  render: () => (
    <Surface tone="dark">
      <div style={row}>
        <IconButton icon={Share2} label="Share, ghost" />
        <IconButton icon={Share2} label="Share, on a photo" variant="onPhoto" />
      </div>
    </Surface>
  ),
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: { icon: ChevronRight, label: 'التالي', mirrorInRtl: true },
};

export const Reflow320: Story = {
  ...VariantsAndSizes,
  globals: { viewport: { value: 'reflow320' } },
  play: async ({ canvasElement }) => {
    for (const button of within(canvasElement).getAllByRole('button')) {
      await expect(button.getBoundingClientRect().width).toBeGreaterThanOrEqual(44);
    }
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
