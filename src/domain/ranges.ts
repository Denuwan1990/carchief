/** A from-to range where either end may be open (null). Used for year and price filters. */
export interface NumericRange {
  readonly from: number | null;
  readonly to: number | null;
}

export interface RangeBounds {
  readonly min: number;
  readonly max: number;
}

export type RangeIssue = 'notWholeNumber' | 'belowMinimum' | 'aboveMaximum' | 'inverted';

export type RangeValidation =
  | { readonly valid: true }
  | { readonly valid: false; readonly issue: RangeIssue; readonly field: 'from' | 'to' };

function checkEnd(
  value: number | null,
  field: 'from' | 'to',
  bounds: RangeBounds | undefined,
): RangeValidation {
  if (value === null) return { valid: true };
  if (!Number.isInteger(value)) return { valid: false, issue: 'notWholeNumber', field };
  if (bounds && value < bounds.min) return { valid: false, issue: 'belowMinimum', field };
  if (bounds && value > bounds.max) return { valid: false, issue: 'aboveMaximum', field };
  return { valid: true };
}

/**
 * Validates a range. Shared by the search panel (message linked to the
 * field) and the URL codec (invalid values dropped), so both apply one rule.
 * An inverted range is reported on the `to` field.
 */
export function validateRange(range: NumericRange, bounds?: RangeBounds): RangeValidation {
  const from = checkEnd(range.from, 'from', bounds);
  if (!from.valid) return from;
  const to = checkEnd(range.to, 'to', bounds);
  if (!to.valid) return to;
  if (range.from !== null && range.to !== null && range.from > range.to) {
    return { valid: false, issue: 'inverted', field: 'to' };
  }
  return { valid: true };
}
