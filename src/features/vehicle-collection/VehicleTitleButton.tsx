import { vehicleTitle, type VehicleSummary } from '@/domain';

import { useVehicleCardText } from './useVehicleCardText';
import styles from './VehicleTitleButton.module.css';

export interface VehicleTitleButtonProps {
  readonly vehicle: VehicleSummary;
  /** Opens the vehicle preview. */
  readonly onOpen: () => void;
  readonly id?: string | undefined;
}

/**
 * A vehicle title that opens the vehicle preview, for lists that are not
 * cards (saved vehicles, the comparison). It looks and is named like the
 * title of a vehicle card, so one gesture works everywhere.
 */
export function VehicleTitleButton({ vehicle, onOpen, id }: VehicleTitleButtonProps) {
  const text = useVehicleCardText();
  return (
    <button
      type="button"
      id={id}
      className={styles.button}
      aria-label={text.detailsName(vehicle)}
      onClick={(event) => {
        // Safari does not focus a button when it is clicked. The preview returns focus to this one.
        event.currentTarget.focus({ preventScroll: true });
        onOpen();
      }}
    >
      <bdi>{vehicleTitle(vehicle)}</bdi>
    </button>
  );
}
