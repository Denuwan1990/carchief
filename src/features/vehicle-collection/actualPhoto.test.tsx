import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { demoVehicles } from '@/data';
import type { VehicleImage, VehicleSummary } from '@/domain';
import type { InterfaceLanguage } from '@/i18n';
import { LocalInventorySource } from '@/services';
import { renderInApp } from '@/test/renderApp';

import { QuoteJourney } from '../enquiries';
import { ConnectedVehicleGrid } from './ConnectedVehicleGrid';

/** The primary demonstration vehicle, with a photograph that the data describes in another way. */
function vehicleWith(change: Partial<VehicleImage>): VehicleSummary {
  const vehicle = demoVehicles.find(({ stockId }) => stockId === 'STK165047');
  if (vehicle?.image === undefined) throw new Error('The fixture has no photograph');
  return { ...vehicle, image: { ...vehicle.image, ...change } };
}

const representative = {
  en: /representative|same model/i,
  fr: /représentative|même modèle/i,
  ar: /تمثيلية|الطراز نفسه/,
} as const;
const actualAlt = {
  en: 'Suzuki Swift (Silver), photo of this vehicle',
  fr: 'Suzuki Swift (Argent), photo de ce véhicule',
  ar: 'Suzuki Swift (فضي)، صورة لهذه السيارة',
} as const;

const places = [
  {
    name: 'card',
    open: (vehicle: VehicleSummary, language: InterfaceLanguage) => {
      renderInApp(<ConnectedVehicleGrid label="Results" vehicles={[vehicle]} />, { language });
      return Promise.resolve(screen.getByRole('article'));
    },
  },
  {
    name: 'preview',
    open: async (vehicle: VehicleSummary, language: InterfaceLanguage) => {
      renderInApp(<ConnectedVehicleGrid label="Results" vehicles={[vehicle]} />, { language });
      const heading = within(screen.getByRole('article')).getByRole('heading');
      await userEvent.click(within(heading).getByRole('button'));
      return screen.findByRole('dialog');
    },
  },
  {
    name: 'quote page',
    open: async (vehicle: VehicleSummary, language: InterfaceLanguage) => {
      renderInApp(<QuoteJourney stock="STK165047" />, {
        language,
        inventorySource: new LocalInventorySource({ vehicles: [vehicle] }),
      });
      return (await screen.findByText('STK165047')).closest('section')!;
    },
  },
] as const;

describe.each(places)('the photograph on the $name', ({ open }) => {
  it.each(['en', 'fr', 'ar'] as const)(
    'is not called representative when it shows the vehicle (%s)',
    async (language) => {
      const region = await open(vehicleWith({ isActualVehicle: true }), language);
      expect(within(region).getByRole('img', { name: actualAlt[language] })).toBeInTheDocument();
      expect(region).not.toHaveTextContent(representative[language]);
    },
  );

  it.each([
    ['the data says that it is another vehicle', false],
    ['the data does not say', undefined],
  ])('keeps its disclosure when %s', async (_name, isActualVehicle) => {
    const region = await open(vehicleWith({ isActualVehicle }), 'en');
    expect(within(region).getByRole('img', { name: /Representative photo\.$/ })).toBeInTheDocument();
    expect(region).toHaveTextContent(representative.en);
  });
});

describe('the credit link of a representative photograph', () => {
  it('is left out when the photograph has no licence record to credit', async () => {
    renderInApp(<QuoteJourney stock="STK165047" />, {
      inventorySource: new LocalInventorySource({ vehicles: [vehicleWith({ licenceId: undefined })] }),
    });
    expect(await screen.findByText(/shows the same model, not this vehicle/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Photo credits' })).not.toBeInTheDocument();
  });
});
