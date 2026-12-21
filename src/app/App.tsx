import { BrowserRouter } from 'react-router';

import { LocaleProvider } from '@/features/locale';

import { AppRoutes } from './AppRoutes';
import { ErrorBoundary } from './ErrorBoundary';

export function App() {
  return (
    <LocaleProvider>
      <ErrorBoundary>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </ErrorBoundary>
    </LocaleProvider>
  );
}
