import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import type { StockId } from '@/domain';
import { localReferenceData } from '@/services';
import { renderInApp } from '@/test/renderApp';

import { AppRoutes } from './AppRoutes';

const latest = () => screen.getByRole('region', { name: 'Latest arrivals' });

beforeEach(() => {
  window.sessionStorage.clear();
});

describe('saved and compared vehicles in session storage', () => {
  it('come back after a reload in the same tab, by stock ID only', async () => {
    const user = userEvent.setup();
    const first = renderInApp(<AppRoutes />, { selectionStorage: window.sessionStorage });
    const compareButtons = await within(latest()).findAllByRole('button', { name: /^Compare / });
    const saveButtons = within(latest()).getAllByRole('button', { name: /^Save / });
    await user.click(compareButtons[0]!);
    await user.click(compareButtons[1]!);
    await user.click(saveButtons[0]!);

    const stored = [
      window.sessionStorage.getItem('carchief.compare'),
      window.sessionStorage.getItem('carchief.saved'),
    ];
    expect(stored.join(' ')).not.toMatch(/Toyota|Honda|Nissan|Mazda|Suzuki|price|@/i);

    first.unmount();
    renderInApp(<AppRoutes />, { selectionStorage: window.sessionStorage });
    const tray = await screen.findByRole('region', { name: 'Vehicle comparison' });
    expect(within(tray).getByText('2 of 3 selected')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Saved, 1 vehicle' })).toBeInTheDocument();
  });

  it('starts empty and keeps working when the stored value is corrupted', async () => {
    window.sessionStorage.setItem('carchief.compare', '{broken');
    window.sessionStorage.setItem('carchief.saved', JSON.stringify({ version: 1, stockIds: ['CCD-999999'] }));
    renderInApp(<AppRoutes />, { selectionStorage: window.sessionStorage });
    await within(latest()).findAllByRole('button', { name: /^Compare / });
    expect(screen.queryByRole('region', { name: 'Vehicle comparison' })).not.toBeInTheDocument();
  });

  it('keeps nothing when the app is given no storage', async () => {
    const user = userEvent.setup();
    renderInApp(<AppRoutes />);
    const compareButtons = await within(latest()).findAllByRole('button', { name: /^Compare / });
    await user.click(compareButtons[0]!);
    expect(window.sessionStorage.length).toBe(0);
  });

  it.each([
    ['does not list its stock IDs', { stockIds: undefined }],
    ['lists only some of them', { stockIds: ['STK165047' as StockId] }],
    ['answers with an empty stock', { stockIds: [], total: 0 }],
  ])('keeps a well-formed saved ID when the service %s', (_name, change) => {
    window.sessionStorage.setItem(
      'carchief.saved',
      JSON.stringify({ version: 1, stockIds: ['CCD-999999', 'not an ID'] }),
    );
    const local = localReferenceData();
    renderInApp(<AppRoutes />, {
      selectionStorage: window.sessionStorage,
      referenceData: { ...local, catalogue: { ...local.catalogue, ...change } },
    });
    expect(screen.getByRole('button', { name: 'Saved, 1 vehicle' })).toBeInTheDocument();
  });
});
