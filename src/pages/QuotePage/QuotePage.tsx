import { useSearchParams } from 'react-router';

import { QuoteRequestPage } from '@/sections';

/** Route /quote. `stock` is optional and validated by the journey; nothing personal is read from the address. */
export function QuotePage() {
  const [params] = useSearchParams();
  return <QuoteRequestPage stock={params.get('stock')} />;
}
