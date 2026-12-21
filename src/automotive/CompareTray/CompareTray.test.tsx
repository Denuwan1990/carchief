import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { StockId } from '@/domain';

import { CompareTray, type CompareTrayItem, type CompareTrayText } from './CompareTray';

const items: CompareTrayItem[] = [
  { stockId: 'STK165047' as StockId, title: '2024 Suzuki Swift Hybrid MZ' },
  { stockId: 'CCD-104501' as StockId, title: '2021 Toyota Sienta G' },
];

const text = (count: number, limit?: string): CompareTrayText => ({
  label: 'Vehicle comparison',
  title: 'Compare',
  count: `${String(count)} of 3 selected`,
  limit,
  remove: (item) => `Remove ${item.title}, ${item.stockId}, from the comparison`,
  clear: 'Clear all',
  compareNow: 'Compare now',
  showList: 'Show compared vehicles',
});

function setup(list = items, limit?: string) {
  const handlers = { onRemove: vi.fn(), onClear: vi.fn(), onCompare: vi.fn() };
  render(<CompareTray items={list} text={text(list.length, limit)} {...handlers} />);
  return handlers;
}

/** jsdom evaluates media queries against a 1024 px window; the tray tests start on a phone. */
function stubViewport(isWide: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      media: query,
      matches: isWide,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

beforeEach(() => {
  stubViewport(false);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('CompareTray', () => {
  it('is a named region that shows the count and every compared vehicle by stock ID', async () => {
    const user = userEvent.setup();
    setup();
    const region = screen.getByRole('region', { name: 'Vehicle comparison' });
    expect(within(region).getByText('2 of 3 selected')).toBeVisible();
    await user.click(within(region).getByRole('button', { name: 'Show compared vehicles' }));
    const list = within(region).getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(list).getByText('STK165047')).toBeVisible();
    expect(within(list).getByText('2021 Toyota Sienta G')).toBeVisible();
  });

  it('keeps the limit line in a pre-rendered status region and fills it only when full', () => {
    setup();
    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();
  });

  it('shows one collection-level line when the comparison is full', () => {
    const three = [...items, { stockId: 'CCD-104311' as StockId, title: '2022 Honda Vezel e:HEV Z' }];
    setup(three, '3 of 3 selected. Remove a vehicle to add another.');
    expect(screen.getByRole('status')).toHaveTextContent('3 of 3 selected. Remove a vehicle to add another.');
  });

  it('collapses to a one-line summary on phones with a toggle that reports its state', async () => {
    const user = userEvent.setup();
    setup();
    const toggle = screen.getByRole('button', { name: 'Show compared vehicles' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('list')).toBeVisible();
  });

  it('removes by stock ID and moves focus to the next remove button', async () => {
    const user = userEvent.setup();
    const handlers = { onRemove: vi.fn(), onClear: vi.fn(), onCompare: vi.fn() };
    const { rerender } = render(<CompareTray items={items} text={text(2)} {...handlers} />);
    await user.click(screen.getByRole('button', { name: 'Show compared vehicles' }));
    await user.click(
      screen.getByRole('button', {
        name: 'Remove 2024 Suzuki Swift Hybrid MZ, STK165047, from the comparison',
      }),
    );
    expect(handlers.onRemove).toHaveBeenCalledWith('STK165047');
    const rest = items.slice(1);
    rerender(<CompareTray items={rest} text={text(1)} {...handlers} />);
    expect(
      screen.getByRole('button', { name: 'Remove 2021 Toyota Sienta G, CCD-104501, from the comparison' }),
    ).toHaveFocus();
  });

  it('always shows the list from 48em, without the phone toggle', () => {
    stubViewport(true);
    setup();
    expect(screen.queryByRole('button', { name: 'Show compared vehicles' })).not.toBeInTheDocument();
    expect(screen.getByRole('list')).toBeVisible();
  });

  it('offers Clear all and Compare now', async () => {
    const user = userEvent.setup();
    const handlers = setup();
    await user.click(screen.getByRole('button', { name: 'Clear all' }));
    await user.click(screen.getByRole('button', { name: 'Compare now' }));
    expect(handlers.onClear).toHaveBeenCalledOnce();
    expect(handlers.onCompare).toHaveBeenCalledOnce();
  });
});
