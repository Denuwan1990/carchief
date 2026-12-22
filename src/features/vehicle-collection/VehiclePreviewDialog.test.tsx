import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { demoVehicles } from '@/data';
import { renderInApp } from '@/test/renderApp';

import { ConnectedVehicleGrid } from './ConnectedVehicleGrid';

const byId = (stockId: string) => {
  const vehicle = demoVehicles.find((item) => item.stockId === stockId);
  if (!vehicle) throw new Error(`fixture ${stockId}`);
  return vehicle;
};

describe('Vehicle preview from a card', () => {
  it('opens a preview named by the title with the stock ID, full details and a stock-specific quote link', async () => {
    const user = userEvent.setup();
    renderInApp(<ConnectedVehicleGrid label="Results" vehicles={[byId('STK165047')]} />);
    await user.click(
      screen.getByRole('button', { name: '2024 Suzuki Swift Hybrid MZ, STK165047, view details' }),
    );

    const dialog = await screen.findByRole('dialog', { name: '2024 Suzuki Swift Hybrid MZ' });
    expect(dialog).toHaveAccessibleDescription(/STK165047/);
    expect(within(dialog).getByText('Right-hand drive')).toBeVisible();
    expect(within(dialog).getByText('Source country')).toBeVisible();
    expect(within(dialog).getAllByText('Japan').length).toBeGreaterThan(0);
    expect(
      within(dialog).getByRole('link', {
        name: 'Request a quote for 2024 Suzuki Swift Hybrid MZ, STK165047',
      }),
    ).toHaveAttribute('href', '/quote?stock=STK165047');
  });

  it('says that the photograph is not this vehicle and links to its credit', async () => {
    const user = userEvent.setup();
    renderInApp(<ConnectedVehicleGrid label="Results" vehicles={[byId('STK165047'), byId('CCD-104420')]} />);
    await user.click(screen.getByRole('button', { name: /STK165047, view details/ }));
    const dialog = await screen.findByRole('dialog');
    expect(
      within(dialog).getByRole('img', {
        name: 'Suzuki Swift (Silver), front three-quarter view. Representative photo.',
      }),
    ).toBeVisible();
    expect(within(dialog).getByText(/shows the same model, not this vehicle/)).toBeVisible();
    expect(within(dialog).getByRole('link', { name: 'Photo credits' })).toHaveAttribute(
      'href',
      '/info/image-credits',
    );
    await user.keyboard('{Escape}');

    await user.click(screen.getByRole('button', { name: /CCD-104420, view details/ }));
    const withoutPhoto = await screen.findByRole('dialog', { name: /Mazda CX-5/ });
    expect(within(withoutPhoto).getByText('Photo not available')).toBeVisible();
    expect(within(withoutPhoto).queryByText(/shows the same model/)).not.toBeInTheDocument();
  });

  it('returns focus to the title button when closed with Escape', async () => {
    const user = userEvent.setup();
    renderInApp(<ConnectedVehicleGrid label="Results" vehicles={[byId('STK165047')]} />);
    const title = screen.getByRole('button', { name: /STK165047, view details/ });
    await user.click(title);
    await screen.findByRole('dialog');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(title).toHaveFocus();
    });
  });

  it('offers a similar car or a general quote, never a quote, for a reserved vehicle', async () => {
    const user = userEvent.setup();
    renderInApp(<ConnectedVehicleGrid label="Results" vehicles={[byId('CCD-104312')]} />);
    await user.click(screen.getByRole('button', { name: /CCD-104312, view details/ }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).queryByRole('link', { name: /^Request a quote for/ })).not.toBeInTheDocument();
    expect(within(dialog).getByText(/This vehicle is reserved/)).toBeVisible();
    expect(within(dialog).getByRole('link', { name: 'Find a similar car' })).toHaveAttribute(
      'href',
      '/find-a-car?make=Nissan&model=X-Trail&body=suv',
    );
    expect(within(dialog).getByRole('link', { name: 'Request a general quote' })).toHaveAttribute(
      'href',
      '/quote',
    );
  });

  it('says a missing value is not stated rather than leaving it blank', async () => {
    const user = userEvent.setup();
    const withoutColour = { ...byId('STK165047'), colour: undefined };
    renderInApp(<ConnectedVehicleGrid label="Results" vehicles={[withoutColour]} />);
    await user.click(screen.getByRole('button', { name: /STK165047, view details/ }));
    const dialog = await screen.findByRole('dialog');
    const colour = within(dialog).getByText('Colour').closest('div');
    expect(colour).toHaveTextContent('Not stated');
  });
});
