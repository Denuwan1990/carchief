import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { PriceState, StockId, VehicleSummary } from '@/domain';
import type { InterfaceLanguage } from '@/i18n';
import { renderWithProviders } from '@/test/render';

import { useVehicleCardText } from './useVehicleCardText';

const vehicle: VehicleSummary = {
  stockId: 'STK165047' as StockId,
  make: 'Suzuki',
  model: 'Swift',
  variant: 'Hybrid MZ',
  year: 2024,
  bodyType: 'hatchback',
  fuel: 'hybrid',
  transmission: 'cvt',
  mileageKm: 12400,
  engineCc: 1197,
  price: { kind: 'known', amountUsd: 14900 },
  availability: 'inStock',
  isNewArrival: true,
  stockLocationCountryCode: 'JP',
};

const normalise = (value: string) => value.replace(/[\u00a0\u202f\u200f\u061c]/g, ' ');

function Probe({ price }: { readonly price: PriceState }) {
  const text = useVehicleCardText();
  const display = text.price(price);
  const specs = text.specifications(vehicle);
  return (
    <dl>
      <dt>price</dt>
      <dd>{display.kind === 'message' ? display.text : display.amount}</dd>
      <dt>previous</dt>
      <dd>
        {display.kind === 'discounted'
          ? `${display.previousLabel}: ${display.previous} / ${display.saving ?? ''}`
          : '-'}
      </dd>
      <dt>save</dt>
      <dd>{text.saveName(vehicle)}</dd>
      <dt>compare</dt>
      <dd>{text.compareName(vehicle)}</dd>
      <dt>status</dt>
      <dd>{text.statusLabel('reserved')}</dd>
      <dt>specs</dt>
      <dd>{specs.map((item) => `${item.label}=${item.value}`).join('; ')}</dd>
    </dl>
  );
}

const read = (term: string) => normalise(screen.getByText(term).nextElementSibling?.textContent ?? '');

function renderProbe(price: PriceState, language: InterfaceLanguage = 'en', currency = 'USD') {
  renderWithProviders(<Probe price={price} />, { language, currency });
}

describe('useVehicleCardText', () => {
  it('formats a known price in the selected currency with the currency code', () => {
    renderProbe({ kind: 'known', amountUsd: 14900 });
    expect(read('price')).toBe('USD 14,900');
  });

  it('converts with the fixed sample rate and formats by language (French)', () => {
    renderProbe({ kind: 'known', amountUsd: 14900 }, 'fr', 'EUR');
    expect(read('price')).toBe('13 700 EUR');
  });

  it('describes a discount with the previous price and the saving', () => {
    renderProbe({ kind: 'discounted', amountUsd: 52800, previousUsd: 55500 });
    expect(read('previous')).toBe('Previous price: USD 55,500 / Save USD 2,700');
  });

  it.each<[PriceState, string]>([
    [{ kind: 'onRequest' }, 'Price on request'],
    [{ kind: 'unknown' }, 'Price not available'],
    [{ kind: 'known', amountUsd: 0 }, 'Price not available'],
  ])('shows %o as a message', (price, message) => {
    renderProbe(price);
    expect(read('price')).toBe(message);
  });

  it('names actions with the title and the stock ID', () => {
    renderProbe({ kind: 'onRequest' });
    expect(read('save')).toBe('Save 2024 Suzuki Swift Hybrid MZ, STK165047');
    expect(read('compare')).toBe('Compare 2024 Suzuki Swift Hybrid MZ, STK165047');
  });

  it('formats specifications by language', () => {
    renderProbe({ kind: 'onRequest' }, 'fr');
    expect(read('specs')).toBe(
      'Kilométrage=12 400 km; Carburant=Hybride; Transmission=CVT; Moteur=1 197 cm³',
    );
  });

  it('translates statuses (Arabic)', () => {
    renderProbe({ kind: 'onRequest' }, 'ar');
    expect(read('status')).toBe('محجوزة');
  });
});
