import type { ReactNode } from 'react';
import { useParams } from 'react-router';

import { isInfoSlug, SimulatedInfo } from '@/sections';

/** Route /info/:slug. An unknown slug shows `notFound`, which the app supplies. */
export function SimulatedInfoPage({ notFound }: { readonly notFound: ReactNode }) {
  const { slug } = useParams();
  return isInfoSlug(slug) ? <SimulatedInfo slug={slug} /> : notFound;
}
