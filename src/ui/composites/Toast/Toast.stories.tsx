import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/ui/primitives/Button';
import { ToastRegion, type ToastItem } from './Toast';

const savedToast: ToastItem = {
  id: 'saved',
  tone: 'success',
  message: '2024 Suzuki Swift Hybrid saved to your shortlist',
};

const sampleToasts: readonly ToastItem[] = [
  savedToast,
  { id: 'currency', tone: 'info', message: 'Prices are now shown in LKR' },
  { id: 'failed', tone: 'error', message: 'We could not send your request. Try again.' },
];

const meta = {
  title: 'Composites/Toast',
  component: ToastRegion,
  tags: ['autodocs'],
  args: {
    toasts: sampleToasts,
    onDismiss: fn(),
    dismissLabel: 'Dismiss notification',
    regionLabel: 'Notifications',
    // Long enough that the documentation examples stay on screen.
    autoDismissMs: 600000,
  },
  parameters: {
    docs: {
      story: { inline: false, iframeHeight: 320 },
      description: {
        component: [
          'Brief, non-blocking notifications at the bottom inline-end corner. `ToastRegion` is presentational: the application owns the queue, renders the current `toasts` and removes one when `onDismiss(id)` is called.',
          '',
          '**Use** for confirmations of an action the visitor just took ("Saved to your shortlist") and for recoverable failures. **Do not** use toasts for information the visitor must read to continue, for form validation (use `ErrorSummary` and field errors), or for more than one short sentence.',
          '',
          '**Timing.** Info and success toasts dismiss themselves after `autoDismissMs` (6000 ms by default). The timer pauses while the toast is hovered or contains focus and resumes with the remaining time. Error toasts and toasts with an action never dismiss themselves.',
          '',
          '**Keyboard**',
          '',
          '| Key | Action |',
          '| --- | --- |',
          '| Tab | Reaches the action and dismiss buttons of each toast in order |',
          '| Enter or Space | Runs the action or dismisses the toast |',
          '',
          'Toasts never take focus. When a focused toast is dismissed, focus moves to the next toast, or back to where it was before entering the region.',
          '',
          '**Accessibility.** The labelled region and its polite live list are always rendered, even when empty, so screen readers announce toasts as they are added without interrupting. Each tone has its own icon, so meaning never relies on colour. Every toast has a dismiss button named by `dismissLabel`.',
          '',
          '**Responsive.** Full width with a 16 px margin on phones; a 26rem column at the inline end from 48em. `isRaised` lifts the region above a bottom tray such as the compare tray.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof ToastRegion>;

export default meta;
type Story = StoryObj<typeof meta>;

let nextId = 0;

/** Demonstrates the application-owned queue: buttons add toasts, the region asks to remove them. */
function QueueDemo({ autoDismissMs }: { readonly autoDismissMs?: number | undefined }) {
  const [toasts, setToasts] = useState<readonly ToastItem[]>([]);
  const add = (toast: Omit<ToastItem, 'id'>) => {
    nextId += 1;
    setToasts((current) => [...current, { ...toast, id: `toast-${String(nextId)}` }]);
  };
  const dismiss = (id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  };
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
      <Button
        variant="secondary"
        onPress={() => {
          add({ tone: 'success', message: '2024 Suzuki Swift Hybrid saved to your shortlist' });
        }}
      >
        Save STK165047
      </Button>
      <Button
        variant="outline"
        onPress={() => {
          add({
            tone: 'info',
            message: '2021 Toyota Land Cruiser Prado TX removed from your shortlist',
            action: {
              label: 'Undo',
              onPress: () => {
                add({ tone: 'success', message: '2021 Toyota Land Cruiser Prado TX restored' });
              },
            },
          });
        }}
      >
        Remove STK165112
      </Button>
      <Button
        variant="text"
        onPress={() => {
          add({ tone: 'error', message: 'We could not send your request. Try again.' });
        }}
      >
        Send request (fails)
      </Button>
      <ToastRegion
        toasts={toasts}
        onDismiss={dismiss}
        dismissLabel="Dismiss notification"
        regionLabel="Notifications"
        autoDismissMs={autoDismissMs}
      />
    </div>
  );
}

export const ApplicationQueue: Story = {
  render: () => <QueueDemo />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const region = canvas.getByRole('region', { name: 'Notifications' });
    await expect(within(region).queryAllByRole('listitem')).toHaveLength(0);
    await userEvent.click(canvas.getByRole('button', { name: 'Send request (fails)' }));
    await expect(within(region).getByRole('listitem')).toHaveTextContent('We could not send your request');
    await userEvent.click(within(region).getByRole('button', { name: 'Dismiss notification' }));
    await expect(within(region).queryAllByRole('listitem')).toHaveLength(0);
  },
};

export const AutoDismiss: Story = {
  render: () => <QueueDemo autoDismissMs={1500} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const region = canvas.getByRole('region', { name: 'Notifications' });
    await userEvent.click(canvas.getByRole('button', { name: 'Save STK165047' }));
    await expect(within(region).getByRole('listitem')).toHaveTextContent('saved to your shortlist');
    await waitFor(() => expect(within(region).queryAllByRole('listitem')).toHaveLength(0), { timeout: 4000 });
  },
};

export const Tones: Story = {
  play: async ({ canvasElement }) => {
    const items = within(canvasElement).getAllByRole('listitem');
    await expect(items.map((item) => item.dataset.tone)).toEqual(['success', 'info', 'error']);
  },
};

export const WithAction: Story = {
  args: {
    toasts: [
      {
        id: 'removed',
        tone: 'info',
        message: '2021 Toyota Land Cruiser Prado TX removed from your shortlist',
        action: { label: 'Undo', onPress: fn() },
      },
    ],
  },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Undo' }));
    const [toast] = args.toasts;
    await expect(toast?.action?.onPress).toHaveBeenCalledTimes(1);
  },
};

export const UndoReplacingARemovedControl: Story = {
  args: {
    toasts: [
      {
        id: 'cleared',
        tone: 'info',
        message: 'Comparison cleared',
        action: {
          label: 'Undo',
          accessibleName: 'Undo, restore the comparison',
          onPress: fn(),
          dismissOnPress: true,
          autoFocus: true,
        },
      },
    ],
  },
  parameters: {
    docs: {
      description: {
        story:
          'For an action that replaces a control which just disappeared, such as Undo after "Clear all" removed the compare tray that held focus. `autoFocus` moves focus to the action when the toast appears, `accessibleName` starts with the visible word, and `dismissOnPress` closes the toast after the action runs. The toast never dismisses itself.',
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const undo = within(canvasElement).getByRole('button', { name: 'Undo, restore the comparison' });
    await expect(undo).toHaveFocus();
    await userEvent.click(undo);
    const [toast] = args.toasts;
    await expect(toast?.action?.onPress).toHaveBeenCalledTimes(1);
    await expect(args.onDismiss).toHaveBeenCalledWith('cleared');
  },
};

export const RaisedAboveTray: Story = {
  args: { isRaised: true, toasts: [savedToast] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('region')).toHaveAttribute('data-raised', 'true');
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    regionLabel: 'الإشعارات',
    dismissLabel: 'إغلاق الإشعار',
    toasts: [
      { id: 'saved-ar', tone: 'success', message: 'تم حفظ سوزوكي سويفت هايبرد 2024 في قائمتك المختصرة' },
      { id: 'failed-ar', tone: 'error', message: 'تعذر إرسال طلبك. حاول مرة أخرى.' },
    ],
  },
  play: async ({ canvasElement }) => {
    const region = within(canvasElement).getByRole('region', { name: 'الإشعارات' });
    await expect(within(region).getAllByRole('button', { name: 'إغلاق الإشعار' })).toHaveLength(2);
  },
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByRole('listitem')).toHaveLength(3);
  },
};
