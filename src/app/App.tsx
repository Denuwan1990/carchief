import { BrowserRouter } from 'react-router';

import { LocaleProvider } from '@/features/locale';
import { readSessionStorage } from '@/services';

import { AppProviders } from './AppProviders';
import { AppRoutes } from './AppRoutes';
import { ErrorBoundary } from './ErrorBoundary';
import { createLanguageStore } from './preferenceStores';
import { createServices } from './services';

/** Read once: session storage lasts for this tab and is cleared when the tab closes. */
const selectionStorage = readSessionStorage();
const languageStore = createLanguageStore(selectionStorage);

/** Simulated requests take a short, fixed time so the sending state is visible. Nothing leaves the browser. */
const services = createServices({ latencyMs: 900 });

export function App() {
  return (
    <LocaleProvider store={languageStore}>
      <ErrorBoundary>
        <BrowserRouter>
          <AppProviders
            selectionStorage={selectionStorage}
            inventorySource={services.inventory}
            quoteService={services.quote}
            sourcingService={services.sourcing}
          >
            <AppRoutes />
          </AppProviders>
        </BrowserRouter>
      </ErrorBoundary>
    </LocaleProvider>
  );
}
