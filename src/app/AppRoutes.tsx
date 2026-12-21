import { Route, Routes } from 'react-router';

import { HomePage, SimulatedInfoPage } from '@/pages';

import { AppLayout } from './AppLayout';
import { NotFoundPage } from './NotFoundPage';

/** Route table: the homepage (which holds the search state in its query string), interim pages and not found. */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<HomePage />} />
        <Route path="info/:slug" element={<SimulatedInfoPage notFound={<NotFoundPage />} />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
