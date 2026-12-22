import { useSearchParams } from 'react-router';

import { QuoteRequestPage } from '@/sections';

/**
 * Route /quote. `stock` is optional: a blank one is a general quote, any other is validated by the journey.
 * Nothing personal is read from the address.
 */
export function QuotePage() {
  const [params] = useSearchParams();
  const stock = params.get('stock');
  return <QuoteRequestPage stock={stock?.trim() === '' ? null : stock} />;
}
