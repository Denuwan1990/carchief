/**
 * Interim destinations for journeys that later phases build.
 * Each opens a labelled simulated page instead of a dead end.
 */
export const infoSlugs = [
  'payments',
  'about',
  'story',
  'figures',
  'stories',
  'faq',
  'reviews',
  'contact',
  'concierge',
  'assistant',
  'whatsapp',
  'portal',
  'signin',
  'register',
  'account',
  'terms',
  'privacy',
  'cookies',
  'image-credits',
] as const;

export type InfoSlug = (typeof infoSlugs)[number];

export function isInfoSlug(value: string | undefined): value is InfoSlug {
  return infoSlugs.some((slug) => slug === value);
}

export const infoHref = (slug: InfoSlug) => `/info/${slug}`;

/** The quotation and sourcing pages (they replaced the interim pages of the same journeys). */
export const quoteHref = '/quote';
export const sourcingHref = '/find-a-car';
export const quoteHrefFor = (stockId: string) => `/quote?stock=${encodeURIComponent(stockId)}`;

/** ICU select keys cannot contain hyphens: "how-to-buy" becomes "howToBuy". */
export const infoMessageKey = (slug: InfoSlug) =>
  slug.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
