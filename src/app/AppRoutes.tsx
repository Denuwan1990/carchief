import { Route, Routes } from 'react-router';

import { AppLayout } from './AppLayout';
import { FoundationPage } from './FoundationPage';
import { NotFoundPage } from './NotFoundPage';

/** Route table. The homepage will replace FoundationPage at route /, which will also hold the search state. */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<FoundationPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
