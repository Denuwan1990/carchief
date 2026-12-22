import { useSearchParams } from 'react-router';

import { SourcingRequestPage } from '@/sections';

/** Route /find-a-car with optional make, model and body type to start from. */
export function SourcingPage() {
  const [params] = useSearchParams();
  return <SourcingRequestPage search={params} />;
}
