import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { Button } from '@/ui/primitives/Button';
import { Surface } from '@/ui/primitives/Surface';
import { Alert } from './Alert';

const meta = {
  title: 'Composites/Alert',
  component: Alert,
  tags: ['autodocs'],
  args: {
    tone: 'info',
    title: 'Shipping schedule changed',
    children: 'The next sailing to Hambantota leaves on 14 March. Your estimated arrival moves by one week.',
  },
  argTypes: {
    tone: { control: 'inline-radio', options: ['error', 'warning', 'info', 'success', 'neutral'] },
    headingLevel: { control: 'inline-radio', options: [2, 3, 4] },
  },
  parameters: {
    docs: {
      description: {
        component: [
          'An inline status message with a tone, an icon, an optional heading and an optional action.',
          '',
          '**Use** for messages about the current page or section: a changed shipping schedule, a reserved vehicle, a successful save that needs no further action. **Do not** use it for transient confirmations (use a toast), for form errors (use `ErrorSummary`), or for load failures (use `ErrorState`).',
          '',
          '**Keyboard.** The alert itself is not focusable; any `action` keeps its own keyboard behaviour.',
          '',
          '**Accessibility.** Each tone pairs its colour with a distinct icon (exclamation circle, triangle, information, check) and the text states the meaning, so colour is never the only cue. By default the alert has no live role and is read in page order. Set `isUrgent` only for time-critical messages that are inserted after load and must interrupt; it adds `role="alert"`. Choose `headingLevel` to fit the page outline.',
          '',
          '**Responsive.** The alert fills its container; text and actions wrap at 320 px.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(
      canvas.getByRole('heading', { level: 3, name: 'Shipping schedule changed' }),
    ).toBeInTheDocument();
    await expect(canvas.queryByRole('alert')).not.toBeInTheDocument();
  },
};

export const Tones: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      <Alert tone="error" title="Request not sent">
        We could not send your quote request for STK165047. Check your connection and try again.
      </Alert>
      <Alert tone="warning" title="Vehicle reserved">
        The 2021 Toyota Land Cruiser Prado TX is reserved by another buyer until Friday.
      </Alert>
      <Alert tone="info" title="Price reduced">
        The price of the 2024 Suzuki Swift Hybrid dropped by USD 450 this week.
      </Alert>
      <Alert tone="success" title="Saved">
        Your destination port is now Mombasa.
      </Alert>
      <Alert tone="neutral">Prices exclude import duty, which depends on the destination country.</Alert>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const tones = Array.from(canvasElement.querySelectorAll('[data-tone]')).map((node) =>
      node.getAttribute('data-tone'),
    );
    await expect(tones).toEqual(['error', 'warning', 'info', 'success', 'neutral']);
  },
};

export const WithAction: Story = {
  args: {
    tone: 'warning',
    title: 'Vehicle reserved',
    children:
      'The 2021 Toyota Land Cruiser Prado TX is reserved until Friday. We can notify you if it becomes available.',
    action: (
      <Button variant="secondary" size="sm" onPress={fn()}>
        Notify me
      </Button>
    ),
  },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Notify me' });
    await userEvent.click(button);
    await expect(button).toBeInTheDocument();
  },
};

export const Urgent: Story = {
  args: {
    tone: 'error',
    isUrgent: true,
    title: 'Session ending',
    children: 'Your quote will be cleared in 2 minutes. Save it to keep your answers.',
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('alert')).toHaveTextContent('Session ending');
  },
};

export const OnDarkSurface: Story = {
  render: (args) => (
    <Surface tone="dark">
      <div style={{ padding: 24 }}>
        <Alert {...args} tone="success" title="Quote sent">
          We will reply about shipping to Durban within one working day.
        </Alert>
      </div>
    </Surface>
  ),
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    tone: 'warning',
    title: 'تغير جدول الشحن',
    children: 'تغادر الرحلة التالية إلى هامبانتوتا في 14 مارس.',
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('heading', { name: 'تغير جدول الشحن' })).toBeInTheDocument();
  },
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  args: {
    action: (
      <Button variant="text" size="sm">
        View shipping times to Chattogram and Jebel Ali
      </Button>
    ),
  },
};
