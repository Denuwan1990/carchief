import { Navigate, Route, Routes } from 'react-router';

import { heroPhotos, imageCredits } from '@/data';
import {
  GuideIndexPage,
  GuidePage,
  HomePage,
  ImageCreditsPage,
  QuotePage,
  SimulatedInfoPage,
  SourcingPage,
} from '@/pages';

import { AppLayout } from './AppLayout';
import { NotFoundPage } from './NotFoundPage';

/**
 * Route table: the homepage (which holds the search state in its query
 * string), quotation and sourcing pages, interim pages and not found. The old
 * interim addresses of the two request journeys redirect to the real pages.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage heroPhotos={heroPhotos} />} />
        <Route path="quote" element={<QuotePage />} />
        <Route path="find-a-car" element={<SourcingPage />} />
        <Route path="guides" element={<GuideIndexPage />} />
        <Route path="guides/:slug" element={<GuidePage notFound={<NotFoundPage />} />} />
        <Route path="info/how-to-buy" element={<Navigate to="/guides/how-to-buy" replace />} />
        <Route path="info/shipping-guide" element={<Navigate to="/guides/shipping" replace />} />
        <Route path="info/price-includes" element={<Navigate to="/guides/price-includes" replace />} />
        <Route path="info/guides" element={<Navigate to="/guides" replace />} />
        <Route path="info/request-quote" element={<Navigate to="/quote" replace />} />
        <Route path="info/find-a-car" element={<Navigate to="/find-a-car" replace />} />
        <Route path="info/image-credits" element={<ImageCreditsPage credits={imageCredits} />} />
        <Route path="info/:slug" element={<SimulatedInfoPage notFound={<NotFoundPage />} />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
