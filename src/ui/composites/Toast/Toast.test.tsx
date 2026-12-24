import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Dialog } from '../Dialog';
import { StickyInsetProvider } from '../StickyInset';
import { ToastRegion, type ToastItem } from './Toast';

const saved: ToastItem = {
  id: 't1',
  tone: 'success',
  message: '2024 Suzuki Swift Hybrid saved to your shortlist',
};
const info: ToastItem = { id: 't2', tone: 'info', message: 'Prices now shown in LKR' };
const failed: ToastItem = { id: 't3', tone: 'error', message: 'We could not send your request' };

function renderRegion(
  toasts: readonly ToastItem[],
  extra: { autoDismissMs?: number; isRaised?: boolean } = {},
) {
  const onDismiss = vi.fn();
  const utils = render(
    <ToastRegion
      toasts={toasts}
      onDismiss={onDismiss}
      dismissLabel="Dismiss notification"
      regionLabel="Notifications"
      {...extra}
    />,
  );
  return { onDismiss, ...utils };
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

describe('ToastRegion', () => {
  it('is always rendered as a labelled region with a polite live list, even when empty', () => {
    renderRegion([]);
    const region = screen.getByRole('region', { name: 'Notifications' });
    const list = within(region).getByRole('list', { hidden: true });
    expect(list).toHaveAttribute('aria-live', 'polite');
    expect(within(region).queryAllByRole('listitem')).toHaveLength(0);
  });

  it('renders each toast with its message and a dismiss button', () => {
    renderRegion([saved, failed]);
    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent(saved.message);
    expect(items[0]).toHaveAttribute('data-tone', 'success');
    expect(within(items[1]!).getByRole('button', { name: 'Dismiss notification' })).toBeInTheDocument();
  });

  it('calls onDismiss with the id when the dismiss button is pressed', async () => {
    const user = userEvent.setup();
    const { onDismiss } = renderRegion([failed]);
    await user.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(onDismiss).toHaveBeenCalledWith('t3');
  });

  it('moves focus to the next toast when a focused toast is dismissed', async () => {
    const user = userEvent.setup();
    const { onDismiss } = renderRegion([failed, saved]);
    const [first, second] = screen.getAllByRole('button', { name: 'Dismiss notification' });
    await user.click(first!);
    expect(onDismiss).toHaveBeenCalledWith('t3');
    expect(second).toHaveFocus();
  });

  it('returns focus to where it came from when the last focused toast is dismissed', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    render(
      <>
        <button type="button">Send request</button>
        <ToastRegion
          toasts={[failed]}
          onDismiss={onDismiss}
          dismissLabel="Dismiss notification"
          regionLabel="Notifications"
        />
      </>,
    );
    await user.click(screen.getByRole('button', { name: 'Send request' }));
    await user.tab();
    expect(screen.getByRole('button', { name: 'Dismiss notification' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onDismiss).toHaveBeenCalledWith('t3');
    expect(screen.getByRole('button', { name: 'Send request' })).toHaveFocus();
  });

  it('stays usable while a dialog is open, and a press on it does not close the dialog', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <>
        <ToastRegion
          toasts={[failed]}
          onDismiss={onDismiss}
          dismissLabel="Dismiss notification"
          regionLabel="Notifications"
        />
        <Dialog title="Menu" closeLabel="Close" isOpen onOpenChange={onOpenChange}>
          <a href="/faq">FAQ</a>
        </Dialog>
      </>,
    );
    // By role: content behind an open dialog is hidden from assistive technology and not found.
    await user.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(onDismiss).toHaveBeenCalledWith('t3');
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('can sit above a bottom tray', () => {
    renderRegion([], { isRaised: true });
    expect(screen.getByRole('region')).toHaveAttribute('data-raised', 'true');
  });
});

/*
 * Timer rules run on fake timers. user-event is not used in this block: Testing Library's
 * async wrapper waits on a real setTimeout(0) that Vitest's fake clock never advances, so
 * hover and focus are driven with fireEvent and act instead.
 */
describe('ToastRegion timers', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('auto-dismisses info and success toasts after the default 6000 ms', () => {
    const { onDismiss } = renderRegion([saved, info]);
    advance(5999);
    expect(onDismiss).not.toHaveBeenCalled();
    advance(1);
    expect(onDismiss).toHaveBeenCalledWith('t1');
    expect(onDismiss).toHaveBeenCalledWith('t2');
  });

  it('honours a custom auto-dismiss delay', () => {
    const { onDismiss } = renderRegion([info], { autoDismissMs: 10000 });
    advance(9999);
    expect(onDismiss).not.toHaveBeenCalled();
    advance(1);
    expect(onDismiss).toHaveBeenCalledWith('t2');
  });

  it('never auto-dismisses error toasts', () => {
    const { onDismiss } = renderRegion([failed]);
    advance(60000);
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('never auto-dismisses toasts with an action, and runs the action', () => {
    const onUndo = vi.fn();
    const removed: ToastItem = {
      id: 't4',
      tone: 'info',
      message: 'Removed from your shortlist',
      action: { label: 'Undo', onPress: onUndo },
    };
    const { onDismiss } = renderRegion([removed]);
    advance(60000);
    expect(onDismiss).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(onUndo).toHaveBeenCalledTimes(1);
  });

  it('pauses the timer while hovered and resumes with the remaining time', () => {
    const { onDismiss } = renderRegion([info]);
    advance(3000);
    fireEvent.pointerEnter(screen.getByRole('listitem'));
    advance(20000);
    expect(onDismiss).not.toHaveBeenCalled();
    fireEvent.pointerLeave(screen.getByRole('listitem'));
    advance(2999);
    expect(onDismiss).not.toHaveBeenCalled();
    advance(1);
    expect(onDismiss).toHaveBeenCalledWith('t2');
  });

  it('pauses the timer while the toast contains focus', () => {
    const { onDismiss } = renderRegion([info]);
    advance(1000);
    act(() => {
      screen.getByRole('button', { name: 'Dismiss notification' }).focus();
    });
    advance(20000);
    expect(onDismiss).not.toHaveBeenCalled();
    act(() => {
      screen.getByRole('button', { name: 'Dismiss notification' }).blur();
    });
    advance(5000);
    expect(onDismiss).toHaveBeenCalledWith('t2');
  });
});

describe('ToastRegion actions that replace a removed control', () => {
  const cleared: ToastItem = {
    id: 't9',
    tone: 'info',
    message: 'Comparison cleared',
    action: {
      label: 'Undo',
      accessibleName: 'Undo, restore the comparison',
      onPress: vi.fn(),
      dismissOnPress: true,
      autoFocus: true,
    },
  };

  it('names the action with its visible word first', () => {
    renderRegion([cleared]);
    expect(screen.getByRole('button', { name: 'Undo, restore the comparison' })).toBeInTheDocument();
  });

  it('moves focus to an auto-focus action when the toast appears', () => {
    renderRegion([cleared]);
    expect(screen.getByRole('button', { name: 'Undo, restore the comparison' })).toHaveFocus();
  });

  it('runs the action, then dismisses the toast when asked to', () => {
    const onPress = vi.fn();
    const { onDismiss } = renderRegion([{ ...cleared, action: { ...cleared.action!, onPress } }]);
    fireEvent.click(screen.getByRole('button', { name: 'Undo, restore the comparison' }));
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledWith('t9');
  });
});

describe('ToastRegion and keyboard focus', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('keeps focus clear of the toasts without taking room in the layout', () => {
    vi.stubGlobal('innerHeight', 800);
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const height = this.tagName === 'OL' ? 180 : 0;
      return {
        x: 0,
        y: 500,
        top: 500,
        bottom: 500 + height,
        left: 0,
        right: 400,
        width: 400,
        height,
        toJSON: () => ({}),
      };
    });
    render(
      <StickyInsetProvider gap={8}>
        <ToastRegion
          toasts={[saved]}
          onDismiss={vi.fn()}
          dismissLabel="Dismiss notification"
          regionLabel="Notifications"
        />
      </StickyInsetProvider>,
    );
    const root = document.documentElement.style;
    expect(root.getPropertyValue('scroll-padding-block-end')).toBe('308px');
    expect(root.getPropertyValue('--cc-sticky-inset-block-end')).toBe('');
  });
});
