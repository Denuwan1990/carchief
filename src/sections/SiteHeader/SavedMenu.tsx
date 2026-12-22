import { Heart, X } from 'lucide-react';
import { useIntl } from 'react-intl';

import { useToast } from '@/features/announcements';
import { destinationMessages, useDestination, useDestinationNames } from '@/features/destination';
import { useVehicleLookup } from '@/features/inventory';
import {
  useUntilNavigation,
  VehiclePreviewDialog,
  vehicleTitle,
  VehicleTitleButton,
} from '@/features/vehicle-collection';
import { useWishlist } from '@/features/wishlist';
import { IconButton, LtrIsolate, PopoverDisclosure } from '@/ui';

import { navMessages as n } from '../messages';
import styles from './SiteHeader.module.css';

/**
 * Saved vehicles for this visit (wishlist entry), identified by stock ID. A
 * title opens the vehicle preview, where the quote starts. The list stays open
 * under the preview, so closing it returns focus to the same title.
 */
export function SavedMenu() {
  const intl = useIntl();
  const wishlist = useWishlist();
  const ids = [...wishlist.savedIds];
  const vehicles = useVehicleLookup(ids);
  const { dismissPassing } = useToast();
  const { port } = useDestination();
  const { portName } = useDestinationNames();
  const [isOpen, setIsOpen] = useUntilNavigation<true>();
  const [previewId, setPreviewId] = useUntilNavigation<string>();
  const previewed = vehicles.find((vehicle) => vehicle.stockId === previewId) ?? null;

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
          <p className={styles.panelTitle}>{intl.formatMessage(n.savedTitle)}</p>
          {vehicles.length === 0 ? (
            <p className={styles.panelNote}>{intl.formatMessage(n.savedEmpty)}</p>
          ) : (
            <ul className={styles.savedList}>
              {vehicles.map((vehicle) => {
                const title = vehicleTitle(vehicle);
                return (
                  <li key={vehicle.stockId} className={styles.savedItem}>
                    <span className={styles.savedText}>
                      <LtrIsolate className={styles.savedId}>{vehicle.stockId}</LtrIsolate>
                      <VehicleTitleButton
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
                        wishlist.toggle(vehicle.stockId);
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
