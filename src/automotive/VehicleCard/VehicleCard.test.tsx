import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { documentationImage, englishCardText, sampleVehicle, withOverrides } from '../sampleData';
import { VehicleCard, type VehicleCardProps } from './VehicleCard';

function renderCard(props: Partial<VehicleCardProps> = {}) {
  const handlers = { onToggleSave: vi.fn(), onToggleCompare: vi.fn(), onNotify: vi.fn() };
  render(
    <VehicleCard
      vehicle={sampleVehicle}
      text={englishCardText}
      isSaved={false}
      isCompared={false}
      {...handlers}
      {...props}
    />,
  );
  return handlers;
}

describe('VehicleCard', () => {
  it('is an article named by the vehicle title', () => {
    renderCard();
    const card = screen.getByRole('article', { name: '2024 Suzuki Swift Hybrid MZ' });
    expect(
      within(card).getByRole('heading', { level: 3, name: '2024 Suzuki Swift Hybrid MZ' }),
    ).toBeInTheDocument();
  });

  it('labels a photograph as representative, in view and in its text alternative', () => {
    renderCard({ vehicle: withOverrides({ image: documentationImage }) });
    expect(screen.getByRole('img', { name: /Suzuki Swift.*representative/i })).toBeInTheDocument();
    expect(screen.getByText('Representative photo')).toBeInTheDocument();
  });

  it('has no representative label on a photograph of the vehicle itself', () => {
    const image = { ...documentationImage, isActualVehicle: true };
    renderCard({ vehicle: withOverrides({ image }) });
    expect(screen.getByRole('img', { name: 'Suzuki Swift, photo of this vehicle' })).toBeInTheDocument();
    expect(screen.queryByText(/representative/i)).not.toBeInTheDocument();
  });

  it('treats a photograph as representative when the data does not say what it shows', () => {
    const image = { ...documentationImage, isActualVehicle: undefined };
    renderCard({ vehicle: withOverrides({ image }) });
    expect(screen.getByText('Representative photo')).toBeInTheDocument();
  });

  it('shows no photograph label next to the missing-photo state', () => {
    renderCard({ vehicle: withOverrides({ image: undefined }) });
    expect(screen.getByText('Photo not available')).toBeInTheDocument();
    expect(screen.queryByText('Representative photo')).not.toBeInTheDocument();
  });

  it('keeps a hyphenated model name on one line', () => {
    renderCard({
      vehicle: withOverrides({ make: 'Mazda', model: 'CX-5', variant: '25S L Package', year: 2023 }),
    });
    const heading = screen.getByRole('heading', { name: '2023 Mazda CX-5 25S L Package' });
    expect(within(heading).getByText('CX-5')).toHaveAttribute('data-nowrap');
  });

  it('isolates the title text so the heading follows the card direction', () => {
    renderCard();
    const heading = screen.getByRole('heading', { name: '2024 Suzuki Swift Hybrid MZ' });
    expect(heading).not.toHaveAttribute('dir');
    expect(heading.querySelector('bdi')).toHaveTextContent('2024 Suzuki Swift Hybrid MZ');
  });

  it('uses the requested heading level', () => {
    renderCard({ headingLevel: 2 });
    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
  });

  it('links the title when a details URL is given', () => {
    renderCard({ href: '/vehicles/STK165047' });
    expect(screen.getByRole('link', { name: '2024 Suzuki Swift Hybrid MZ' })).toHaveAttribute(
      'href',
      '/vehicles/STK165047',
    );
  });

  it('opens details from the title when a handler is given, naming the stock ID after the visible title', async () => {
    const user = userEvent.setup();
    const onOpenDetails = vi.fn();
    renderCard({ onOpenDetails });
    const button = screen.getByRole('button', {
      name: '2024 Suzuki Swift Hybrid MZ, STK165047, view details',
    });
    expect(within(screen.getByRole('heading', { level: 3 })).getByRole('button')).toBe(button);
    await user.click(button);
    expect(onOpenDetails).toHaveBeenCalledWith('STK165047');
  });

  it('shows the stock ID as isolated left-to-right text', () => {
    renderCard();
    expect(screen.getByText('Stock ID')).toBeInTheDocument();
    expect(screen.getByText('STK165047').closest('bdi')).toHaveAttribute('dir', 'ltr');
  });

  it('shows status, specifications, price and the demonstration note', () => {
    renderCard();
    expect(screen.getByText('New arrival')).toBeInTheDocument();
    expect(screen.getByText('12,400 km')).toBeInTheDocument();
    expect(screen.getByText('USD 14,900')).toBeInTheDocument();
    expect(screen.getByText('Demonstration price')).toBeInTheDocument();
  });

  it('shows the labelled fallback when the vehicle has no photograph', () => {
    renderCard();
    expect(screen.getByText('Photo not available')).toBeInTheDocument();
  });

  it('exposes the visible photo-unavailable text to assistive technology', () => {
    renderCard();
    expect(screen.getByText('Photo not available').closest('[aria-hidden="true"]')).toBeNull();
  });

  it('never shows a number for a price on request', () => {
    renderCard({ vehicle: withOverrides({ price: { kind: 'onRequest' } }) });
    expect(screen.getByText('Price on request')).toBeInTheDocument();
    expect(screen.queryByText(/USD/)).not.toBeInTheDocument();
  });

  it('calls the save and compare handlers with the stock ID', async () => {
    const user = userEvent.setup();
    const handlers = renderCard();
    await user.click(screen.getByRole('button', { name: 'Save 2024 Suzuki Swift Hybrid MZ, STK165047' }));
    await user.click(screen.getByRole('button', { name: 'Compare 2024 Suzuki Swift Hybrid MZ, STK165047' }));
    expect(handlers.onToggleSave).toHaveBeenCalledWith('STK165047');
    expect(handlers.onToggleCompare).toHaveBeenCalledWith('STK165047');
  });

  it('reflects saved and compared state through aria-pressed', () => {
    renderCard({ isSaved: true, isCompared: true });
    expect(screen.getByRole('button', { name: /^Save/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /^Compare/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('offers Notify me only for reserved vehicles', async () => {
    const user = userEvent.setup();
    const handlers = renderCard({ vehicle: withOverrides({ availability: 'reserved' }) });
    expect(screen.getByText('Reserved')).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Notify me about 2024 Suzuki Swift Hybrid MZ, STK165047' }),
    );
    expect(handlers.onNotify).toHaveBeenCalledWith('STK165047');
  });

  it('has no Notify me button for a vehicle in stock', () => {
    renderCard();
    expect(screen.queryByRole('button', { name: /Notify me/ })).not.toBeInTheDocument();
  });

  it('renders the destination estimate slot', () => {
    renderCard({ estimate: <p>Estimated delivery to Hambantota: USD 1,450</p> });
    expect(screen.getByText('Estimated delivery to Hambantota: USD 1,450')).toBeInTheDocument();
  });

  it('exposes the layout for the premium surface', () => {
    renderCard({ layout: 'premium' });
    expect(screen.getByRole('article')).toHaveAttribute('data-layout', 'premium');
  });
});
