import { BrowserRouter } from 'react-router';

import { LocaleProvider } from '@/features/locale';
import { readSessionStorage } from '@/services';

import { AppProviders } from './AppProviders';
import { AppRoutes } from './AppRoutes';
import { ErrorBoundary } from './ErrorBoundary';

/** Read once: session storage lasts for this tab and is cleared when the tab closes. */
const selectionStorage = readSessionStorage();

export function App() {
  return (
    <LocaleProvider>
      <ErrorBoundary>
        <BrowserRouter>
          <AppProviders selectionStorage={selectionStorage}>
            <AppRoutes />
          </AppProviders>
        </BrowserRouter>
      </ErrorBoundary>
    </LocaleProvider>
  );
}
