import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import { WishlistButton } from './WishlistButton';

const meta = {
  title: 'Automotive/WishlistButton',
  component: WishlistButton,
  tags: ['autodocs'],
  args: { label: 'Save 2021 Toyota Sienta G, CCD-104502', isSaved: false, onToggle: fn() },
  parameters: {
    docs: {
      description: {
        component:
          'Heart toggle that saves a vehicle. The accessible name is constant and includes the title and stock ID, so two vehicles with the same display name are distinguishable; the state is `aria-pressed` and a filled heart. The saved list is owned by the wishlist feature and keyed by stock ID. 44 by 44 px target; the `onPhoto` variant keeps a solid backing over photography.',
      },
    },
  },
} satisfies Meta<typeof WishlistButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NotSaved: Story = {};
export const Saved: Story = { args: { isSaved: true } };
export const Inline: Story = { args: { variant: 'inline' } };

export const Interactive: Story = {
  render: (args) => {
    const [isSaved, setSaved] = useState(false);
    return (
      <WishlistButton
        {...args}
        isSaved={isSaved}
        onToggle={() => {
          setSaved((value) => !value);
        }}
      />
    );
  },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', {
      name: 'Save 2021 Toyota Sienta G, CCD-104502',
    });
    await userEvent.click(button);
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(button).toHaveAccessibleName('Save 2021 Toyota Sienta G, CCD-104502');
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: { label: 'حفظ 2021 Toyota Sienta G، CCD-104502', isSaved: true },
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
};
