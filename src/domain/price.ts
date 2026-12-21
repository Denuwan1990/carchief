/**
 * Price of a vehicle in the base currency (whole US dollars). A price is
 * never represented as zero: a vehicle without a public price is `onRequest`
 * (ask the seller) or `unknown` (not yet priced).
 */
export type PriceState =
  | { readonly kind: 'known'; readonly amountUsd: number }
  | { readonly kind: 'discounted'; readonly amountUsd: number; readonly previousUsd: number }
  | { readonly kind: 'onRequest' }
  | { readonly kind: 'unknown' };

export type PriceIssue = 'nonPositiveAmount' | 'nonWholeAmount' | 'previousNotHigher';

/** What the interface may show for a price, after conversion to the display currency. */
export type DisplayPrice =
  | { readonly kind: 'amount'; readonly amount: number }
  | {
      readonly kind: 'discounted';
      readonly amount: number;
      readonly previous: number;
      readonly saving: number;
    }
  | { readonly kind: 'onRequest' }
  | { readonly kind: 'unavailable' };

function amountIssues(amount: number): PriceIssue[] {
  if (!Number.isFinite(amount) || amount <= 0) return ['nonPositiveAmount'];
  if (!Number.isInteger(amount)) return ['nonWholeAmount'];
  return [];
}

export function validatePrice(price: PriceState): readonly PriceIssue[] {
  switch (price.kind) {
    case 'known':
      return amountIssues(price.amountUsd);
    case 'discounted': {
      const issues = amountIssues(price.amountUsd);
      if (issues.length > 0) return issues;
      return price.previousUsd > price.amountUsd ? [] : ['previousNotHigher'];
    }
    case 'onRequest':
    case 'unknown':
      return [];
  }
}

/**
 * Decides how a price is shown. Invalid data and conversions that round to
 * nothing become `unavailable`, so the interface never shows 0 as a price.
 */
export function toDisplayPrice(price: PriceState, convert: (amountUsd: number) => number): DisplayPrice {
  if (validatePrice(price).length > 0) return { kind: 'unavailable' };
  switch (price.kind) {
    case 'known': {
      const amount = convert(price.amountUsd);
      return amount > 0 ? { kind: 'amount', amount } : { kind: 'unavailable' };
    }
    case 'discounted': {
      const amount = convert(price.amountUsd);
      const previous = convert(price.previousUsd);
      if (amount <= 0) return { kind: 'unavailable' };
      if (previous <= amount) return { kind: 'amount', amount };
      return { kind: 'discounted', amount, previous, saving: previous - amount };
    }
    case 'onRequest':
      return { kind: 'onRequest' };
    case 'unknown':
      return { kind: 'unavailable' };
  }
}

/** Sort key: the amount actually charged, or null when no public price exists. */
export function comparablePrice(price: PriceState): number | null {
  if (validatePrice(price).length > 0) return null;
  return price.kind === 'known' || price.kind === 'discounted' ? price.amountUsd : null;
}

const unpricedRank: Record<PriceState['kind'], number> = {
  known: 0,
  discounted: 0,
  onRequest: 1,
  unknown: 2,
};

/** Ascending by price; vehicles on request, then unknown prices, come last. */
export function comparePriceAscending(a: PriceState, b: PriceState): number {
  const left = comparablePrice(a);
  const right = comparablePrice(b);
  if (left !== null && right !== null) return left - right;
  if (left !== null) return -1;
  if (right !== null) return 1;
  return unpricedRank[a.kind] - unpricedRank[b.kind];
}
