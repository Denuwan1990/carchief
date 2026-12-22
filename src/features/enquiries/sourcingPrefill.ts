import { bodyTypeOrder, cleanText } from '@/domain';

import type { SourcingPrefill } from './SourcingForm';

const maxLength = 60;

/**
 * Reads the optional make, model and body type from a /find-a-car address.
 * Text is cleaned of hidden control characters and cut to 60 characters; an unknown body type is ignored.
 * Nothing personal is ever read from or written to the address.
 */
export function parseSourcingPrefill(params: URLSearchParams): SourcingPrefill {
  const text = (key: string) => {
    const value = cleanText(params.get(key) ?? '')
      .slice(0, maxLength)
      .trim();
    return value === '' ? undefined : value;
  };
  const body = params.get('body');
  return {
    make: text('make'),
    model: text('model'),
    bodyType: bodyTypeOrder.find((value) => value === body),
  };
}
