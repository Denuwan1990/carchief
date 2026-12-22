import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { demoVehicles } from '@/data';
import type { StockId } from '@/domain';
import { renderInApp } from '@/test/renderApp';

import { ConnectedVehicleGrid } from './ConnectedVehicleGrid';

const four = demoVehicles.slice(0, 4);

describe('ConnectedVehicleGrid', () => {
  it('announces a saved vehicle by title and stock ID', async () => {
    const user = userEvent.setup();
    renderInApp(<ConnectedVehicleGrid label="Latest arrivals" vehicles={four} />);
    await user.click(screen.getByRole('button', { name: 'Save 2024 Suzuki Swift Hybrid MZ, STK165047' }));
    const region = screen.getByRole('region', { name: 'Notifications' });
    expect(
      // The name is isolated (U+2068, U+2069), so it also keeps its order inside Arabic text.
      within(region).getByText('\u20682024 Suzuki Swift Hybrid MZ\u2069, STK165047, saved to your shortlist'),
    ).toBeVisible();
  });

  it('keeps a full comparison unchanged and explains it on the card, not with a toast per press', async () => {
    const user = userEvent.setup();
    renderInApp(<ConnectedVehicleGrid label="Latest arrivals" vehicles={four} />, {
      initialCompare: four.slice(0, 3).map((vehicle) => vehicle.stockId),
    });
    const fourth = four[3];
    if (!fourth) throw new Error('fixture');
    const compare = screen.getByRole('button', {
      name: `Compare 2022 Honda Vezel e:HEV Z, ${fourth.stockId}`,
    });
    expect(compare).toHaveAttribute('aria-disabled', 'true');
    expect(compare).toHaveAccessibleDescription(/Comparison is full \(3 of 3\)/);
    await user.click(compare);
    expect(compare).toHaveAttribute('aria-pressed', 'false');
    // The collection-level line lives in the compare tray (CompareTray tests), so the toast region stays empty.
    expect(
      within(screen.getByRole('region', { name: 'Notifications' })).queryAllByRole('listitem'),
    ).toHaveLength(0);
  });

  it('shows the destination estimate slot only as a demonstration message', () => {
    renderInApp(<ConnectedVehicleGrid label="Latest arrivals" vehicles={four} />);
    expect(screen.getAllByText('Choose a port for shipping details')).toHaveLength(4);
  });

  it('keeps saved state by stock ID when the same vehicle appears in two collections', async () => {
    const user = userEvent.setup();
    const swift = demoVehicles.filter((vehicle) => vehicle.stockId === ('STK165047' as StockId));
    renderInApp(
      <>
        <ConnectedVehicleGrid label="Latest arrivals" vehicles={swift} />
        <ConnectedVehicleGrid label="Search results" vehicles={swift} />
      </>,
    );
    const [first, second] = screen.getAllByRole('button', {
      name: 'Save 2024 Suzuki Swift Hybrid MZ, STK165047',
    });
    if (!first || !second) throw new Error('two cards expected');
    await user.click(first);
    expect(second).toHaveAttribute('aria-pressed', 'true');
  });
});
