import { CompareTrayContainer } from '@/features/compare-tray';

import { COMPARE_TRAY_ID } from './SiteHeader/useOpenCompare';

/** The compare tray at the end of every page, reachable from the header Compare entry. */
export function CompareTraySlot() {
  return <CompareTrayContainer id={COMPARE_TRAY_ID} />;
}
