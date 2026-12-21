/** ISO 4217 currency code, for example "USD". */
export type CurrencyCode = string;

/** A display currency with a fixed sample rate (demonstration data, not a live rate). */
export interface CurrencyDefinition {
  readonly code: CurrencyCode;
  /** Units of this currency per US dollar. */
  readonly ratePerUsd: number;
  /** Converted prices are rounded to this step (for example 100, or 10000 for yen). */
  readonly roundingStep: number;
}

/** Converts a base price and rounds it to the currency step; a positive price never becomes 0. */
export function convertFromUsd(amountUsd: number, currency: CurrencyDefinition): number {
  if (amountUsd <= 0) return 0;
  const rounded =
    Math.round((amountUsd * currency.ratePerUsd) / currency.roundingStep) * currency.roundingStep;
  return Math.max(rounded, currency.roundingStep);
}
