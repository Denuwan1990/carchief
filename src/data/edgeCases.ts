import type { StockId } from '@/domain';

/** Stock IDs of the vehicles that exercise each documented edge case. */
export const edgeCases = {
  primary: 'STK165047' as StockId,
  discounted: 'CCD-104233' as StockId,
  priceOnRequest: 'CCD-104311' as StockId,
  reserved: 'CCD-104312' as StockId,
  unavailable: 'CCD-104700' as StockId,
  /** Every vehicle lacks a photograph until licensed images are added; this one stays without one by design. */
  missingPhoto: 'CCD-104420' as StockId,
  longTitle: 'CCD-104610' as StockId,
  /** Same display name ("2021 Toyota Sienta G"), different vehicles. */
  sameDisplayName: ['CCD-104501' as StockId, 'CCD-104502' as StockId] as const,
} as const;
