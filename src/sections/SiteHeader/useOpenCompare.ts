import { useIntl } from 'react-intl';

import { useToast } from '@/features/announcements';

import { navMessages as n } from '../messages';

/** The compare tray's id; the Compare entries of the header and the menu move focus to it. */
export const COMPARE_TRAY_ID = 'compare-tray';

/** What a Compare entry does: moves focus to the tray, or says how to start when nothing is compared. */
export function useOpenCompare(): () => void {
  const intl = useIntl();
  const { notify } = useToast();
  return () => {
    const tray = document.getElementById(COMPARE_TRAY_ID);
    if (tray === null) notify({ tone: 'info', message: intl.formatMessage(n.compareEmpty) });
    else tray.focus();
  };
}
