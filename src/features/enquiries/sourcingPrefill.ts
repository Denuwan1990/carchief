import { bodyTypeOrder } from '@/domain';

import type { SourcingPrefill } from './SourcingForm';

const maxLength = 60;

/**
 * Reads the optional make, model and body type from a /find-a-car address.
 * Text is trimmed and cut to 60 characters; an unknown body type is ignored.
 * Nothing personal is ever read from or written to the address.
 */
export function parseSourcingPrefill(params: URLSearchParams): SourcingPrefill {
  const text = (key: string) => {
    const value = params.get(key)?.trim().slice(0, maxLength) ?? '';
    return value === '' ? undefined : value;
  };
  const body = params.get('body');
  return {
    make: text('make'),
    model: text('model'),
    bodyType: bodyTypeOrder.find((value) => value === body),
  };
}
