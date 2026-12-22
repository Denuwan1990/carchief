import type { ReactNode } from 'react';
import { useParams } from 'react-router';

import { GuideArticle, GuideIndex, isGuideSlug } from '@/sections';

/** Route /guides/:slug. An unknown slug shows `notFound`, which the app supplies. */
export function GuidePage({ notFound }: { readonly notFound: ReactNode }) {
  const { slug } = useParams();
  return isGuideSlug(slug) ? <GuideArticle slug={slug} /> : notFound;
}

/** Route /guides. */
export function GuideIndexPage() {
  return <GuideIndex />;
}
