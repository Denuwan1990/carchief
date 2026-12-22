import { Heart, X } from 'lucide-react';
import { useIntl } from 'react-intl';

import { useVehicleLookup } from '@/features/inventory';
import { vehicleTitle } from '@/features/vehicle-collection';
import { useWishlist } from '@/features/wishlist';
import { IconButton, LtrIsolate, PopoverDisclosure } from '@/ui';

import { navMessages as n } from '../messages';
import styles from './SiteHeader.module.css';

/** Saved vehicles for this visit (wishlist entry), identified by stock ID. */
export function SavedMenu() {
  const intl = useIntl();
  const wishlist = useWishlist();
  const ids = [...wishlist.savedIds];
  const vehicles = useVehicleLookup(ids);

  return (
    <PopoverDisclosure
      label={intl.formatMessage(n.saved)}
      accessibleName={intl.formatMessage(n.savedCount, { count: ids.length })}
      icon={Heart}
      hideLabelBelow="md"
      align="end"
      panelLabel={intl.formatMessage(n.savedTitle)}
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
                    <span>
                      <bdi>{title}</bdi>
                    </span>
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
  );
}
