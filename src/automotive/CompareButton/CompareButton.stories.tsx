import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import { CompareButton } from './CompareButton';

const meta = {
  title: 'Automotive/CompareButton',
  component: CompareButton,
  tags: ['autodocs'],
  args: {
    label: 'Compare',
    accessibleName: 'Compare 2021 Toyota Sienta G, CCD-104501',
    isCompared: false,
    onToggle: fn(),
  },
  decorators: [
    (Story) => (
      <div style={{ maxInlineSize: 280 }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'Toggle that adds a vehicle to the comparison (three at most). The visible label stays "Compare" in both states and starts the accessible name (WCAG 2.5.3); the state is `aria-pressed` plus a check icon. When the comparison is full and this vehicle is not in it, the button becomes unavailable: it stays focusable, is exposed with `aria-disabled="true"`, ignores presses, uses the disabled colours and a no-entry icon, and the limit message is its description for assistive technology. The message is not repeated visually on every card (the comparison tray in C6a shows it once). A compared vehicle can always be removed. The limit itself is applied by the compare feature, not by this component. Keyboard: Tab to focus, Enter or Space to toggle.',
      },
    },
  },
} satisfies Meta<typeof CompareButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NotCompared: Story = {};

export const Compared: Story = { args: { isCompared: true } };

export const LimitReached: Story = {
  args: { limitMessage: 'You can compare up to 3 vehicles. Remove one to add another.' },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: /^Compare/ });
    await expect(button).toHaveAttribute('aria-disabled', 'true');
    await expect(button).toHaveAccessibleDescription(
      'You can compare up to 3 vehicles. Remove one to add another.',
    );
    await userEvent.click(button);
    await expect(button).toHaveFocus();
    await expect(args.onToggle).not.toHaveBeenCalled();
  },
};

/** A vehicle already in a full comparison stays available, so it can be removed. */
export const ComparedAtLimit: Story = {
  args: { isCompared: true, limitMessage: 'You can compare up to 3 vehicles. Remove one to add another.' },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: /^Compare/ });
    await expect(button).not.toHaveAttribute('aria-disabled');
    await userEvent.click(button);
    await expect(args.onToggle).toHaveBeenCalledTimes(1);
  },
};

export const Interactive: Story = {
  render: (args) => {
    const [isCompared, setCompared] = useState(false);
    return (
      <CompareButton
        {...args}
        isCompared={isCompared}
        onToggle={() => {
          setCompared((value) => !value);
        }}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: /^Compare/ });
    await userEvent.click(button);
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard(' ');
    await expect(button).toHaveAttribute('aria-pressed', 'false');
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: { label: 'مقارنة', accessibleName: 'مقارنة 2021 Toyota Sienta G، CCD-104501', isCompared: true },
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
};
