import { BrowserRouter } from 'react-router';

import { LocaleProvider } from '@/features/locale';
import { readSessionStorage, SimulatedQuoteService, SimulatedSourcingService } from '@/services';

import { AppProviders } from './AppProviders';
import { AppRoutes } from './AppRoutes';
import { ErrorBoundary } from './ErrorBoundary';
import { createLanguageStore } from './preferenceStores';

/** Read once: session storage lasts for this tab and is cleared when the tab closes. */
const selectionStorage = readSessionStorage();
const languageStore = createLanguageStore(selectionStorage);

/** Simulated requests take a short, fixed time so the sending state is visible. Nothing leaves the browser. */
const simulation = { latencyMs: 900 };
const quoteService = new SimulatedQuoteService({ simulation });
const sourcingService = new SimulatedSourcingService({ simulation });

export function App() {
  return (
    <LocaleProvider store={languageStore}>
      <ErrorBoundary>
        <BrowserRouter>
          <AppProviders
            selectionStorage={selectionStorage}
            quoteService={quoteService}
            sourcingService={sourcingService}
          >
            <AppRoutes />
          </AppProviders>
        </BrowserRouter>
      </ErrorBoundary>
    </LocaleProvider>
  );
}
