import { demoCurrencies, demoVehicles, destinationCountries, ports } from '@/data';
import { buildSearchCatalogue } from '@/domain';

import type { ReferenceData } from './ReferenceData';

/** Reference data of the demonstration stock that `LocalInventorySource` searches. */
export function localReferenceData(): ReferenceData {
  return {
    catalogue: buildSearchCatalogue(demoVehicles),
    currencies: demoCurrencies,
    countryCodes: destinationCountries.map((country) => country.code),
    ports,
    requestMode: 'local',
  };
}
