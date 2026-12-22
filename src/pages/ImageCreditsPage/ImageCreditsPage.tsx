import { ImageCredits, type CreditedImage } from '@/sections';

/** Route /info/image-credits. The app supplies the licence records. */
export function ImageCreditsPage({ credits }: { readonly credits: readonly CreditedImage[] }) {
  return <ImageCredits credits={credits} />;
}
