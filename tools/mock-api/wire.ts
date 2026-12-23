import type { VehicleSummary } from '../../src/domain';
import type { ReferenceData } from '../../src/services';
import { filesOf, mediaPath } from './media';

/* From the demonstration data to the JSON of the contract (docs/api/openapi.yaml). */

/** The demonstration data has no names: the site translates them. A service must send the English one. */
const portNames: Readonly<Record<string, string>> = {
  LKCMB: 'Colombo',
  LKHBA: 'Hambantota',
  KEMBA: 'Mombasa',
  ZADUR: 'Durban',
  AEJEA: 'Jebel Ali',
  BDCGP: 'Chattogram',
};

/** The rates are samples and never change, so neither does their date. */
const ratesAsOf = '2026-01-01T00:00:00Z';

function toWireImage(image: NonNullable<VehicleSummary['image']>) {
  const files = filesOf(image);
  const main = files.find((file) => file.mediaType === 'image/webp' && file.width === image.width);
  if (main === undefined) throw new Error('A demonstration photograph has no main file.');
  return {
    url: mediaPath + main.name,
    width: image.width,
    height: image.height,
    isActualVehicle: image.isActualVehicle === true,
    alternatives: files.map(({ name, width, mediaType }) => ({ url: mediaPath + name, width, mediaType })),
  };
}

export function toWireVehicle({ image, ...vehicle }: VehicleSummary) {
  return { ...vehicle, ...(image === undefined ? {} : { image: toWireImage(image) }) };
}

export function toWireReferenceData(
  { catalogue, currencies, countryCodes, ports }: ReferenceData,
  stockIds: readonly string[] | undefined,
) {
  return {
    isTestSystem: true,
    catalogue: {
      ...catalogue,
      bodyTypes: catalogue.bodyTypes.map(({ bodyType, count }) => ({ value: bodyType, count })),
      stockIds,
    },
    currencies: currencies.map((currency) => ({ ...currency, asOf: ratesAsOf })),
    destinations: {
      countries: countryCodes,
      ports: ports.map(({ id, countryCode }) => ({ id, countryCode, name: portNames[id] ?? id })),
    },
  };
}
