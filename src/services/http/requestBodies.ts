import { cleanContact, cleanText, type ContactDetails, type DestinationSelection } from '@/domain';

import type { QuoteRequest } from '../QuoteService';
import type { SourcingRequest } from '../SourcingService';

/*
 * From the requests of the forms to the bodies of the API contract
 * (docs/api/openapi.yaml). The contract refuses null and empty text, so what
 * is not given is undefined here, and JSON leaves it out.
 */

const given = (text: string | undefined): string | undefined => {
  const cleaned = cleanText(text ?? '');
  return cleaned === '' ? undefined : cleaned;
};

function toContact(contact: ContactDetails) {
  const { name, email, phone, contactCountryCode, replyBy } = cleanContact(contact);
  const hasPhone = phone !== undefined && phone !== '';
  return {
    name,
    email,
    // The country belongs to the phone number. Alone it would be a detail that nobody needs.
    contactCountryCode: hasPhone ? (contactCountryCode ?? undefined) : undefined,
    phone: hasPhone ? phone : undefined,
    replyBy,
  };
}

const toDestination = ({ countryCode, portId }: DestinationSelection) => ({
  countryCode: countryCode ?? undefined,
  portId: portId ?? undefined,
});

export function toQuoteBody(request: QuoteRequest) {
  return {
    stockId: request.stockId ?? undefined,
    destination: toDestination(request.destination),
    contact: toContact(request.contact),
    message: given(request.message),
  };
}

export function toSourcingBody(request: SourcingRequest) {
  const { make, model, bodyType, year, budgetUsd } = request.wishes;
  return {
    wishes: {
      make: given(make),
      model: given(model),
      bodyType,
      yearFrom: year?.from ?? undefined,
      yearTo: year?.to ?? undefined,
      budgetMinUsd: budgetUsd?.from ?? undefined,
      budgetMaxUsd: budgetUsd?.to ?? undefined,
    },
    destination: toDestination(request.destination),
    contact: toContact(request.contact),
    message: given(request.message),
  };
}
