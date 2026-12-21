import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { StockId, VehicleSummary } from '@/domain';
import { renderWithProviders } from '@/test/render';

import { CompareProvider, useCompare } from '../compare';
import { useWishlist, WishlistProvider } from '../wishlist';
import { VehicleCollectionGrid } from './VehicleCollectionGrid';

/*
 * Regression (written before VehicleCard): identity must come from the stock
 * ID, never from the list index or the display name.
 */

const twin = (stockId: string, mileageKm: number, amountUsd: number): VehicleSummary => ({
  stockId: stockId as StockId,
  make: 'Toyota',
  model: 'Sienta',
  variant: 'G',
  year: 2021,
  bodyType: 'mpv',
  fuel: 'hybrid',
  transmission: 'cvt',
  mileageKm,
  engineCc: 1496,
  price: { kind: 'known', amountUsd },
  availability: 'inStock',
  isNewArrival: false,
  stockLocationCountryCode: 'JP',
});

const vehicleA = twin('CCD-104501', 41200, 13900);
const vehicleB = twin('CCD-104502', 58700, 12600);

function SavedProbe() {
  const { savedIds } = useWishlist();
  return <output aria-label="saved stock IDs">{[...savedIds].sort().join(',')}</output>;
}

function ComparedProbe() {
  const { selection } = useCompare();
  return <output aria-label="compared stock IDs">{selection.join(',')}</output>;
}

function Harness({ vehicles }: { readonly vehicles: readonly VehicleSummary[] }) {
  return (
    <WishlistProvider>
      <CompareProvider>
        <h2 id="results-heading">Search results</h2>
        <VehicleCollectionGrid vehicles={vehicles} labelledBy="results-heading" headingLevel={3} />
        <SavedProbe />
        <ComparedProbe />
      </CompareProvider>
    </WishlistProvider>
  );
}

const saveA = () => screen.getByRole('button', { name: 'Save 2021 Toyota Sienta G, CCD-104501' });
const saveB = () => screen.getByRole('button', { name: 'Save 2021 Toyota Sienta G, CCD-104502' });
const compareA = () => screen.getByRole('button', { name: 'Compare 2021 Toyota Sienta G, CCD-104501' });
const compareB = () => screen.getByRole('button', { name: 'Compare 2021 Toyota Sienta G, CCD-104502' });

describe('VehicleCard identity', () => {
  it('keeps the saved vehicle when two cards share a display name and the list is reordered', async () => {
    const user = userEvent.setup();
    const { rerender } = renderWithProviders(<Harness vehicles={[vehicleA, vehicleB]} />);

    const cards = screen.getAllByRole('article');
    expect(cards.map((card) => within(card).getByRole('heading').textContent)).toEqual([
      '2021 Toyota Sienta G',
      '2021 Toyota Sienta G',
    ]);

    await user.click(saveB());
    rerender(<Harness vehicles={[vehicleB, vehicleA]} />);

    expect(saveB()).toHaveAttribute('aria-pressed', 'true');
    expect(saveA()).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('status', { name: 'saved stock IDs' })).toHaveTextContent(/^CCD-104502$/);
    const [firstCard] = screen.getAllByRole('article');
    expect(within(firstCard!).getByText('CCD-104502')).toBeInTheDocument();
  });

  it('keeps the compared vehicle when two cards share a display name and the list is reordered', async () => {
    const user = userEvent.setup();
    const { rerender } = renderWithProviders(<Harness vehicles={[vehicleA, vehicleB]} />);

    await user.click(compareB());
    rerender(<Harness vehicles={[vehicleB, vehicleA]} />);

    expect(compareB()).toHaveAttribute('aria-pressed', 'true');
    expect(compareA()).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('status', { name: 'compared stock IDs' })).toHaveTextContent(/^CCD-104502$/);
  });
});
