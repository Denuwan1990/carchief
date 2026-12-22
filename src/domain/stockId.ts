import { toWesternDigits } from './digits';

declare const stockIdBrand: unique symbol;

/** A validated, canonical stock ID. The only identity of a vehicle: never the title or a list index. */
export type StockId = string & { readonly [stockIdBrand]: true };

/** The primary demonstration reference (a demonstration ID; its details are synthetic). */
export const PRIMARY_DEMO_STOCK_ID = 'STK165047' as StockId;

/** Canonical formats: the demonstration reference format and the synthetic inventory format. */
const CANONICAL = /^(?:STK\d{6}|CCD-\d{6})$/;
const LENIENT = /^(STK|CCD)-?(\d{6})$/;

export function isStockId(value: string): value is StockId {
  return CANONICAL.test(value);
}

/**
 * Normalises what a buyer types (case, spaces, a missing hyphen) to a
 * canonical stock ID, or returns null when the text is not a stock ID.
 */
export function parseStockId(input: string): StockId | null {
  const compact = input.replace(/\s+/g, '').toUpperCase();
  const match = LENIENT.exec(compact);
  if (!match) return null;
  const [, prefix, digits] = match;
  const canonical = prefix === 'CCD' ? `CCD-${digits ?? ''}` : `STK${digits ?? ''}`;
  return isStockId(canonical) ? canonical : null;
}

/**
 * The stock ID a search text names: a complete ID, or the six digits alone
 * when exactly one known ID has them. Digits of any script are read. Null when
 * two known IDs share the digits: the interface never guesses a vehicle.
 */
export function resolveStockId(input: string, known: readonly StockId[]): StockId | null {
  const text = toWesternDigits(input);
  const complete = parseStockId(text);
  if (complete !== null) return complete;
  const digits = text.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(digits)) return null;
  const [match, ...others] = new Set(known.filter((id) => id.endsWith(digits)));
  return match !== undefined && others.length === 0 ? match : null;
}
