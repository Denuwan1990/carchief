import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { LocaleProvider } from '@/features/locale';
import { InventoryError, localReferenceData, type ReferenceData } from '@/services';

import { ReferenceDataGate } from './ReferenceDataGate';

const data = localReferenceData();

function setUp(load: (signal?: AbortSignal) => Promise<ReferenceData>, initial: ReferenceData | null = null) {
  return render(
    <LocaleProvider initialLanguage="en">
      <ReferenceDataGate initial={initial} source={{ load }}>
        {({ requestMode }) => (
          <main>
            <h1>The site</h1>
            <p>{requestMode}</p>
          </main>
        )}
      </ReferenceDataGate>
    </LocaleProvider>,
  );
}

const failure = () => Promise.reject(new InventoryError('unavailable', 'x'));

beforeEach(() => {
  document.title = 'CarChief';
});
afterEach(() => {
  vi.useRealTimers();
});

describe('ReferenceDataGate', () => {
  it('shows the site at once when the data is part of the build, and loads nothing', () => {
    const load = vi.fn(failure);
    setUp(load, data);
    expect(screen.getByRole('heading', { name: 'The site' })).toBeInTheDocument();
    expect(load).not.toHaveBeenCalled();
  });

  it('loads the data once, then shows the site without taking the focus', async () => {
    const load = vi.fn(() => Promise.resolve(data));
    setUp(load);
    expect(screen.queryByRole('heading', { name: 'The site' })).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'The site' })).not.toHaveFocus();
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('says that it loads in a status that was there before, and only when it takes a moment', () => {
    vi.useFakeTimers();
    setUp(() => new Promise(() => undefined));
    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();
    expect(screen.getByRole('main')).toContainElement(
      screen.getByRole('heading', { level: 1, name: 'CarChief' }),
    );
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(status).toHaveTextContent('Loading the vehicle search');
  });

  it('explains a failure, and says so in the title of the page', async () => {
    setUp(failure);
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'We could not load the vehicle searchCheck your connection and try again.',
    );
    expect(document.title).toBe('We could not load the vehicle search | CarChief');
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('keeps the message and the focus in place while it tries again, and after another failure', async () => {
    const user = userEvent.setup();
    let fail: (error: Error) => void = () => undefined;
    const load = vi
      .fn<(signal?: AbortSignal) => Promise<ReferenceData>>()
      .mockImplementationOnce(failure)
      .mockImplementationOnce(() => new Promise((_resolve, reject) => (fail = reject)));
    setUp(load);
    const button = await screen.findByRole('button', { name: 'Try again' });
    await user.click(button);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(button).toHaveFocus();
    act(() => {
      fail(new InventoryError('unavailable', 'x'));
    });
    await waitFor(() => {
      expect(button).toHaveAccessibleName('Try again');
    });
    expect(button).toHaveFocus();
  });

  it('moves the focus to the heading of the site when trying again works', async () => {
    const user = userEvent.setup();
    const load = vi.fn(() => Promise.resolve(data)).mockImplementationOnce(failure);
    setUp(load);
    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'The site' })).toHaveFocus();
    });
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('stops the request when it goes away', () => {
    let stopped: AbortSignal | undefined;
    const { unmount } = setUp((signal) => {
      stopped = signal;
      return new Promise(() => undefined);
    });
    unmount();
    expect(stopped?.aborted).toBe(true);
  });
});
