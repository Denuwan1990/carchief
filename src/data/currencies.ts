import type { CurrencyDefinition } from '@/domain';

/** Display currencies with fixed sample rates. Demonstration values, not live exchange rates. */
export const demoCurrencies: readonly CurrencyDefinition[] = [
  { code: 'USD', ratePerUsd: 1, roundingStep: 100 },
  { code: 'EUR', ratePerUsd: 0.92, roundingStep: 100 },
  { code: 'GBP', ratePerUsd: 0.79, roundingStep: 100 },
  { code: 'AUD', ratePerUsd: 1.52, roundingStep: 100 },
  { code: 'JPY', ratePerUsd: 150, roundingStep: 10000 },
];
