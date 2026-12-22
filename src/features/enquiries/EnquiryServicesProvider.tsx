import { createContext, useContext, useMemo, type ReactNode } from 'react';

import type { QuoteService, SourcingService } from '@/services';

export interface ContactCountry {
  readonly code: string;
  readonly dialCode: string;
}

export interface EnquiryServices {
  readonly quote: QuoteService;
  readonly sourcing: SourcingService;
  /** Countries offered for a contact phone number (independent of the destination). */
  readonly contactCountries: readonly ContactCountry[];
}

const EnquiryServicesContext = createContext<EnquiryServices | null>(null);

export interface EnquiryServicesProviderProps extends EnquiryServices {
  readonly children: ReactNode;
}

/** Supplies the request services and contact reference data; the app chooses simulated or real ones. */
export function EnquiryServicesProvider({
  quote,
  sourcing,
  contactCountries,
  children,
}: EnquiryServicesProviderProps) {
  const value = useMemo(() => ({ quote, sourcing, contactCountries }), [quote, sourcing, contactCountries]);
  return <EnquiryServicesContext.Provider value={value}>{children}</EnquiryServicesContext.Provider>;
}

export function useEnquiryServices(): EnquiryServices {
  const value = useContext(EnquiryServicesContext);
  if (value === null) throw new Error('useEnquiryServices must be used inside EnquiryServicesProvider.');
  return value;
}
