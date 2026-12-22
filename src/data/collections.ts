import type { StockId } from '@/domain';

export const collectionNames = ['latestArrivals', 'premium', 'recommended'] as const;
export type CollectionName = (typeof collectionNames)[number];

const ids = (...values: string[]) => values as StockId[];

/** Curated homepage collections (ordered). An empty collection is simulated by the inventory adapter. */
export const collections: Readonly<Record<CollectionName, readonly StockId[]>> = {
  latestArrivals: ids('STK165047', 'CCD-104805', 'CCD-104234', 'CCD-104420', 'CCD-104610', 'CCD-104311'),
  premium: ids('CCD-104804', 'CCD-104802', 'CCD-104803', 'CCD-104233'),
  recommended: ids('CCD-104501', 'CCD-104806', 'CCD-104312', 'CCD-104502'),
};
