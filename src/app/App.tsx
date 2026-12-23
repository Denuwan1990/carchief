import { BrowserRouter } from 'react-router';

import { LocaleProvider } from '@/features/locale';
import { readSessionStorage } from '@/services';

import { AppProviders } from './AppProviders';
import { AppRoutes } from './AppRoutes';
import { ErrorBoundary } from './ErrorBoundary';
import { createLanguageStore } from './preferenceStores';
import { ReferenceDataGate } from './ReferenceDataGate';
import { createServices, initialReferenceData } from './services';

/** Read once: session storage lasts for this tab and is cleared when the tab closes. */
const selectionStorage = readSessionStorage();
const languageStore = createLanguageStore(selectionStorage);

/** In local mode requests take a short, fixed time, so the sending state is visible, and nothing leaves the browser. */
const services = createServices({ latencyMs: 900 });

export function App() {
  return (
    <LocaleProvider store={languageStore}>
      <ErrorBoundary>
        <BrowserRouter>
          <ReferenceDataGate initial={initialReferenceData} source={services.referenceData}>
            {(referenceData) => (
              <AppProviders
                selectionStorage={selectionStorage}
                referenceData={referenceData}
                services={services}
              >
                <AppRoutes />
              </AppProviders>
            )}
          </ReferenceDataGate>
        </BrowserRouter>
      </ErrorBoundary>
    </LocaleProvider>
  );
}
