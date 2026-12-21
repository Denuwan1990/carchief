import type { Port } from '@/domain';

/** Representative destination countries (examples of a global service, not a complete list). */
export const destinationCountries: readonly { readonly code: string }[] = [
  { code: 'LK' },
  { code: 'KE' },
  { code: 'ZA' },
  { code: 'AE' },
  { code: 'BD' },
];

/** Ports of discharge by UN/LOCODE. Names are localised by the interface catalogues. */
export const ports: readonly Port[] = [
  { id: 'LKCMB', countryCode: 'LK' },
  { id: 'LKHBA', countryCode: 'LK' },
  { id: 'KEMBA', countryCode: 'KE' },
  { id: 'ZADUR', countryCode: 'ZA' },
  { id: 'AEJEA', countryCode: 'AE' },
  { id: 'BDCGP', countryCode: 'BD' },
];
