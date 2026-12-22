import { act, screen } from '@testing-library/react';
import { useEffect } from 'react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderWithProviders } from '@/test/render';

import { ToastProvider, useToast } from './ToastProvider';

let notify: ReturnType<typeof useToast>['notify'] = () => '';
let dismissPassing: ReturnType<typeof useToast>['dismissPassing'] = () => undefined;

function Probe() {
  const toast = useToast();
  useEffect(() => {
    notify = toast.notify;
    dismissPassing = toast.dismissPassing;
  });
  return null;
}

const setup = () =>
  renderWithProviders(
    <ToastProvider>
      <Probe />
    </ToastProvider>,
  );

describe('ToastProvider', () => {
  it('renders a named notification region before any toast exists', () => {
    setup();
    expect(screen.getByRole('region', { name: 'Notifications' })).toBeInTheDocument();
  });

  it('shows a toast and removes it when dismissed', async () => {
    setup();
    act(() => {
      notify({ tone: 'success', message: '2024 Suzuki Swift Hybrid MZ, STK165047, saved' });
    });
    expect(screen.getByText('2024 Suzuki Swift Hybrid MZ, STK165047, saved')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }));
    expect(screen.queryByText('2024 Suzuki Swift Hybrid MZ, STK165047, saved')).not.toBeInTheDocument();
  });

  it('keeps at most three toasts, dropping the oldest', () => {
    setup();
    act(() => {
      for (const n of [1, 2, 3, 4]) notify({ tone: 'info', message: `Message ${n}` });
    });
    expect(screen.queryByText('Message 1')).not.toBeInTheDocument();
    expect(screen.getByText('Message 4')).toBeInTheDocument();
  });

  it('replaces an identical message instead of stacking it', () => {
    setup();
    act(() => {
      notify({ tone: 'info', message: 'Comparison is full' });
      notify({ tone: 'info', message: 'Comparison is full' });
    });
    expect(screen.getAllByText('Comparison is full')).toHaveLength(1);
  });

  it('never pushes out a toast that waits for the visitor (an action or an error) to make room for passing messages', () => {
    setup();
    act(() => {
      notify({
        tone: 'info',
        message: 'Comparison cleared',
        action: { label: 'Undo', onPress: () => undefined },
      });
      notify({ tone: 'info', message: 'First added' });
      notify({ tone: 'info', message: 'Second added' });
      notify({ tone: 'info', message: 'Third added' });
    });
    expect(screen.getByText('Comparison cleared')).toBeInTheDocument();
    expect(screen.queryByText('First added')).not.toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('replaces an earlier passing message on the same topic, and keeps other topics', () => {
    setup();
    act(() => {
      notify({ tone: 'success', message: 'Saved to your shortlist', topic: 'saved' });
      notify({ tone: 'success', message: 'Added (1 of 3)', topic: 'compare' });
      notify({ tone: 'success', message: 'Added (2 of 3)', topic: 'compare' });
    });
    expect(screen.queryByText('Added (1 of 3)')).not.toBeInTheDocument();
    expect(screen.getByText('Added (2 of 3)')).toBeInTheDocument();
    expect(screen.getByText('Saved to your shortlist')).toBeInTheDocument();
  });

  it('keeps an Undo or an error when a newer message on its topic arrives, and when passing messages are dismissed', () => {
    setup();
    act(() => {
      const action = { label: 'Undo', onPress: () => undefined };
      notify({ tone: 'info', message: 'Comparison cleared', topic: 'compare', action });
      notify({ tone: 'error', message: 'Not saved', topic: 'compare' });
      notify({ tone: 'success', message: 'Added (1 of 3)', topic: 'compare' });
    });
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
    act(() => {
      dismissPassing();
    });
    expect(screen.getByText('Comparison cleared')).toBeInTheDocument();
    expect(screen.getByText('Not saved')).toBeInTheDocument();
    expect(screen.queryByText('Added (1 of 3)')).not.toBeInTheDocument();
  });
});
