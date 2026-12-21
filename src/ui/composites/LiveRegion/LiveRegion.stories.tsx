import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/ui/primitives/Button';
import { LiveRegion } from './LiveRegion';

const meta = {
  title: 'Composites/LiveRegion',
  component: LiveRegion,
  tags: ['autodocs'],
  args: { message: '24 vehicles found', isVisible: true },
  argTypes: {
    politeness: { control: 'inline-radio', options: ['polite', 'assertive'] },
  },
  parameters: {
    docs: {
      description: {
        component: [
          'A status region that is always in the DOM, so screen readers register it before its text changes. Use it to announce results that update in place.',
          '',
          '**Use** for result counts after filtering ("24 vehicles found"), saved states ("Added to shortlist") and progress that does not move focus. Keep messages short. **Do not** use `assertive` except for time-critical warnings, and do not announce every keystroke.',
          '',
          '**Keyboard.** Not interactive and never focused.',
          '',
          '**Accessibility.** `polite` (default) renders `role="status"`; `assertive` renders `role="alert"`. The region is cleared and then filled on the next animation frames, and changing `announcementId` repeats an identical message (for example a second "Added to shortlist"). It is visually hidden unless `isVisible` is set.',
          '',
          '**Responsive.** When visible, the text wraps with its container.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof LiveRegion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const VisibleResultCount: Story = {
  play: async ({ canvasElement }) => {
    const region = within(canvasElement).getByRole('status');
    await waitFor(() => expect(region).toHaveTextContent('24 vehicles found'));
  },
};

function ShortlistDemo() {
  const [count, setCount] = useState(0);
  return (
    <div style={{ display: 'grid', gap: 12, justifyItems: 'start' }}>
      <Button
        variant="secondary"
        onPress={() => {
          setCount((current) => current + 1);
        }}
      >
        Save 2024 Suzuki Swift Hybrid
      </Button>
      <LiveRegion message={count > 0 ? 'Added to shortlist' : ''} announcementId={count} isVisible />
    </div>
  );
}

export const RepeatedMessage: Story = {
  render: () => <ShortlistDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const region = canvas.getByRole('status');
    await expect(region).toHaveTextContent('');
    await userEvent.click(canvas.getByRole('button', { name: 'Save 2024 Suzuki Swift Hybrid' }));
    await waitFor(() => expect(region).toHaveTextContent('Added to shortlist'));
    const seen: string[] = [];
    const observer = new MutationObserver(() => seen.push(region.textContent));
    observer.observe(region, { childList: true, subtree: true, characterData: true });
    await userEvent.click(canvas.getByRole('button', { name: 'Save 2024 Suzuki Swift Hybrid' }));
    await waitFor(() => expect(seen).toEqual(['', 'Added to shortlist']));
    observer.disconnect();
  },
};

export const Assertive: Story = {
  args: { politeness: 'assertive', message: 'Your quote will be cleared in 2 minutes' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('alert')).toHaveAttribute('aria-live', 'assertive');
  },
};

export const VisuallyHidden: Story = {
  args: { isVisible: false, message: '3 vehicles found' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('status')).toHaveClass('cc-visually-hidden');
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: { message: 'تم العثور على 24 مركبة' },
  play: async ({ canvasElement }) => {
    const region = within(canvasElement).getByRole('status');
    await waitFor(() => expect(region).toHaveTextContent('تم العثور على 24 مركبة'));
  },
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  args: { message: '24 vehicles found for shipping to Hambantota, Colombo, Mombasa and Durban' },
};
