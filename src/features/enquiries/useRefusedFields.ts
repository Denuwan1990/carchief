import { useState } from 'react';

import type { RequestField } from '@/services';

import type { SubmitFailure } from './useSimulatedSubmit';

/** The typed value of each field a form has, as one comparable text. */
export type FieldValues = Partial<Record<RequestField, string | null>>;

/**
 * The fields a service refused, while they still hold the refused value. A
 * field that changes is no longer marked; the next send checks it again.
 */
export function useRefusedFields(failure: SubmitFailure | null, isSending: boolean, values: FieldValues) {
  const [sentValues, setSentValues] = useState<FieldValues>({});
  const isRefusal = failure?.code === 'invalidRequest' && !isSending;
  const known = isRefusal ? failure.fields.filter((field) => values[field] !== undefined) : [];
  const refused = new Set(known.filter((field) => values[field] === sentValues[field]));

  // Whether the refusal could mark a field when it arrived. The visitor may have changed it while it was sending.
  const [arrival, setArrival] = useState<{ failure: SubmitFailure; hasMark: boolean } | null>(null);
  if (isRefusal && arrival?.failure !== failure) setArrival({ failure, hasMark: refused.size > 0 });

  return {
    isRefusal,
    refused,
    /** True when the refusal needs its own message: it names no field, one this form lacks, or only changed ones. */
    needsMessage: isRefusal && (known.length < failure.fields.length || arrival?.hasMark !== true),
    /** Call when a request is sent, with the values as they are now. */
    rememberSent: () => {
      setSentValues(values);
    },
  };
}
