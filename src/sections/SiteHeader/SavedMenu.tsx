import { Heart, X } from 'lucide-react';
import { useId, useRef } from 'react';
import { useIntl } from 'react-intl';

import type { StockId } from '@/automotive';
import { useToast } from '@/features/announcements';
import { destinationMessages, useDestination, useDestinationNames } from '@/features/destination';
import { useRetryFocus, useVehicleLookup } from '@/features/inventory';
import {
  LookupFailure,
  lookupMessages,
  useUntilNavigation,
  vehicleMessages,
  VehiclePreviewDialog,
  vehicleTitle,
  VehicleTitleButton,
} from '@/features/vehicle-collection';
import { useWishlist } from '@/features/wishlist';
import { IconButton, LtrIsolate, PopoverDisclosure, Skeleton } from '@/ui';

import { navMessages as n } from '../messages';
import styles from './SiteHeader.module.css';

/**
 * Saved vehicles for this visit (wishlist entry), identified by stock ID. A
 * title opens the vehicle preview, where the quote starts. The list stays open
 * under the preview, so closing it returns focus to the same title. A saved
 * vehicle that could not be loaded, or is not listed any more, keeps its row.
 */
export function SavedMenu() {
  const intl = useIntl();
  const wishlist = useWishlist();
  const ids = [...wishlist.savedIds];
  const lookup = useVehicleLookup(ids);
  const { vehicles, missing, failed } = lookup;
  const titleRef = useRef<HTMLParagraphElement>(null);
  const titleId = useId();
  const retry = useRetryFocus(lookup, titleRef);
  const { dismissPassing } = useToast();
  const { port } = useDestination();
  const { portName } = useDestinationNames();
  const [isOpen, setIsOpen] = useUntilNavigation<true>();
  const [previewId, setPreviewId] = useUntilNavigation<string>();
  const previewed = vehicles.find((vehicle) => vehicle.stockId === previewId) ?? null;

  /** The pressed button goes with its row, so focus moves first: to the next title, the previous one, or the list title. */
  const remove = (stockId: StockId) => {
    const loaded = ids.filter((id) => vehicles.some((vehicle) => vehicle.stockId === id));
    const index = loaded.indexOf(stockId);
    const neighbour = loaded[index + 1] ?? loaded[index - 1];
    const title = neighbour === undefined ? null : document.getElementById(`${titleId}-${neighbour}`);
    (title ?? titleRef.current)?.focus();
    wishlist.toggle(stockId);
  };

  return (
    <>
      <PopoverDisclosure
        label={intl.formatMessage(n.saved)}
        accessibleName={intl.formatMessage(n.savedCount, { count: ids.length })}
        icon={Heart}
        hideLabelBelow="md"
        align="end"
        panelLabel={intl.formatMessage(n.savedTitle)}
        className={styles.savedMenu}
        isOpen={isOpen === true}
        onOpenChange={(next) => {
          // Focus and presses in the preview are outside the list, but do not close it.
          if (previewed === null) setIsOpen(next ? true : null);
        }}
      >
        <div className={styles.panelBody}>
          <p ref={titleRef} tabIndex={-1} className={styles.panelTitle}>
            {intl.formatMessage(n.savedTitle)}
          </p>
          <LookupFailure lookup={lookup} onRetry={retry} />
          {ids.length === 0 && <p className={styles.panelNote}>{intl.formatMessage(n.savedEmpty)}</p>}
          {lookup.status === 'loading' && vehicles.length === 0 && (
            <div role="status" aria-label={intl.formatMessage(vehicleMessages.loading)}>
              <Skeleton shape="block" blockSize="3rem" />
            </div>
          )}
          {ids.length > 0 && (
            <ul className={styles.savedList}>
              {ids.map((stockId) => {
                const vehicle = vehicles.find((candidate) => candidate.stockId === stockId);
                if (vehicle === undefined) {
                  const reason = missing.includes(stockId)
                    ? lookupMessages.missingItem
                    : failed.includes(stockId)
                      ? lookupMessages.failedItem
                      : null;
                  if (reason === null) return null;
                  return (
                    <li key={stockId} className={styles.savedItem}>
                      <span className={styles.savedText}>
                        <LtrIsolate className={styles.savedId}>{stockId}</LtrIsolate>
                        <span>{intl.formatMessage(reason)}</span>
                      </span>
                      <IconButton
                        icon={X}
                        size="sm"
                        variant="ghost"
                        label={intl.formatMessage(lookupMessages.remove, {
                          stockId: `\u2068${stockId}\u2069`,
                        })}
                        onPress={() => {
                          // The row goes with its button.
                          titleRef.current?.focus();
                          wishlist.toggle(stockId);
                        }}
                      />
                    </li>
                  );
                }
                const title = vehicleTitle(vehicle);
                return (
                  <li key={vehicle.stockId} className={styles.savedItem}>
                    <span className={styles.savedText}>
                      <LtrIsolate className={styles.savedId}>{vehicle.stockId}</LtrIsolate>
                      <VehicleTitleButton
                        id={`${titleId}-${vehicle.stockId}`}
                        vehicle={vehicle}
                        onOpen={() => {
                          dismissPassing();
                          setPreviewId(vehicle.stockId);
                        }}
                      />
                    </span>
                    <IconButton
                      icon={X}
                      size="sm"
                      variant="ghost"
                      label={intl.formatMessage(n.savedRemove, { title, stockId: vehicle.stockId })}
                      onPress={() => {
                        remove(vehicle.stockId);
                      }}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </PopoverDisclosure>
      <VehiclePreviewDialog
        vehicle={previewed}
        onClose={() => {
          setPreviewId(null);
        }}
        estimate={
          port === null
            ? intl.formatMessage(destinationMessages.noEstimate)
            : intl.formatMessage(destinationMessages.estimate, { port: portName(port) })
        }
      />
    </>
  );
}
