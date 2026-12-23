import { useEffect, useRef } from 'react';
import { useIntl } from 'react-intl';

import { CompareTray, type CompareTrayItem } from '@/automotive';
import { COMPARE_LIMIT, vehicleTitle, type StockId } from '@/domain';
import { focusLandmark, useStickyInset } from '@/ui';

import { useToast } from '../announcements';
import { useCompare } from '../compare';
import { useRetryFocus, useVehicleLookup } from '../inventory';
import { LookupFailure, lookupMessages, outcomeMessages, useUntilNavigation } from '../vehicle-collection';
import { CompareDialog } from './CompareDialog';
import { compareTrayMessages as m } from './messages';

/** The main landmark, focused when the tray disappears from under the keyboard. */
const MAIN_ID = 'main-content';

function focusMain() {
  const main = document.getElementById(MAIN_ID);
  if (main) focusLandmark(main, { preventScroll: true });
}

/**
 * Compare tray wired to the shared selection. It registers its height with
 * the sticky-surface registry so focus and toasts stay clear of it, and owns
 * the comparison dialog.
 */
export function CompareTrayContainer({ id }: { readonly id?: string | undefined }) {
  const intl = useIntl();
  const { notify, dismissPassing } = useToast();
  /** Set by Undo: the restored tray takes focus once it is back on screen. */
  const focusTrayOnReturn = useRef(false);
  const compare = useCompare();
  const lookup = useVehicleLookup(compare.selection);
  const trayRef = useRef<HTMLElement>(null);
  const retry = useRetryFocus(lookup, trayRef);
  /** What was compared when the dialog opened; null while it is closed. */
  const [openedWith, setOpenedWith] = useUntilNavigation<readonly StockId[]>();
  const isVisible = compare.selection.length > 0;
  useStickyInset(trayRef, 'block-end', isVisible);

  useEffect(() => {
    if (isVisible && focusTrayOnReturn.current) {
      focusTrayOnReturn.current = false;
      trayRef.current?.focus({ preventScroll: true });
    }
  }, [isVisible]);

  /** One row for each selected vehicle that is known, in the chosen order. A vehicle still loading has none yet. */
  const items: CompareTrayItem[] = compare.selection.flatMap((stockId) => {
    const vehicle = lookup.vehicles.find((candidate) => candidate.stockId === stockId);
    if (vehicle !== undefined) return [{ stockId, title: vehicleTitle(vehicle) }];
    if (lookup.missing.includes(stockId))
      return [{ stockId, title: intl.formatMessage(lookupMessages.missingItem) }];
    if (lookup.failed.includes(stockId))
      return [{ stockId, title: intl.formatMessage(lookupMessages.failedItem) }];
    return [];
  });
  const isLoaded = (stockId: StockId) => lookup.vehicles.some((vehicle) => vehicle.stockId === stockId);
  const isFull = compare.selection.length >= COMPARE_LIMIT;

  const undoClear = (previous: readonly StockId[]) => {
    const restored = compare.restore(previous);
    if (restored === 0) {
      notify({
        topic: 'compare',
        tone: 'info',
        message: intl.formatMessage(outcomeMessages.compareFull, { limit: COMPARE_LIMIT }),
      });
      return;
    }
    focusTrayOnReturn.current = true;
    notify({
      topic: 'compare',
      tone: 'success',
      message: intl.formatMessage(m.restored, { count: restored }),
    });
  };

  /** The tray that held focus is gone: focus moves to Undo, the next useful control. */
  const offerUndo = (previous: readonly StockId[]) => {
    notify({
      topic: 'compare',
      tone: 'info',
      message: intl.formatMessage(m.cleared),
      action: {
        label: intl.formatMessage(m.undo),
        accessibleName: intl.formatMessage(m.undoName),
        onPress: () => {
          undoClear(previous);
        },
        dismissOnPress: true,
        autoFocus: true,
      },
    });
  };

  const clearAll = () => {
    const previous = compare.selection;
    compare.clear();
    offerUndo(previous);
  };

  // An emptied comparison has no tray to return focus to. This follows the state and not the close
  // button, because browser Back closes the dialog too.
  const wasOpenWith = useRef<readonly StockId[] | null>(null);
  useEffect(() => {
    const before = wasOpenWith.current;
    wasOpenWith.current = openedWith;
    if (before !== null && openedWith === null && !isVisible) offerUndo(before);
  });

  const remove = (stockId: StockId) => {
    const isLast = compare.selection.length === 1;
    compare.toggle(stockId);
    if (isLast) focusMain();
  };

  return (
    <>
      {isVisible && (
        <CompareTray
          ref={trayRef}
          id={id}
          items={items}
          text={{
            label: intl.formatMessage(m.label),
            title: intl.formatMessage(m.title),
            count: intl.formatMessage(m.count, { count: compare.selection.length, limit: COMPARE_LIMIT }),
            limit: isFull ? intl.formatMessage(m.limit, { limit: COMPARE_LIMIT }) : undefined,
            remove: (item) =>
              isLoaded(item.stockId)
                ? intl.formatMessage(m.remove, { title: item.title, stockId: item.stockId })
                : intl.formatMessage(lookupMessages.remove, { stockId: `\u2068${item.stockId}\u2069` }),
            clear: intl.formatMessage(m.clear),
            compareNow: intl.formatMessage(m.compareNow),
            showList: intl.formatMessage(m.showList),
          }}
          notice={lookup.failed.length > 0 ? <LookupFailure lookup={lookup} onRetry={retry} /> : undefined}
          onRemove={remove}
          onClear={clearAll}
          onCompare={() => {
            dismissPassing();
            setOpenedWith(compare.selection);
          }}
        />
      )}
      <CompareDialog
        isOpen={openedWith !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setOpenedWith(null);
        }}
        lookup={lookup}
        onRemove={(stockId) => {
          compare.toggle(stockId);
        }}
      />
    </>
  );
}
