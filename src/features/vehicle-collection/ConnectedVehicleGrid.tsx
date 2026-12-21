import { useIntl } from 'react-intl';

import { COMPARE_LIMIT, vehicleTitle, type VehicleSummary } from '@/domain';

import { useToast } from '../announcements';
import { useCompare } from '../compare';
import { useDestination, useDestinationNames, destinationMessages } from '../destination';
import { outcomeMessages as m } from './outcomeMessages';
import { VehicleCollectionGrid, type VehicleCollectionGridProps } from './VehicleCollectionGrid';

/** Omit that keeps each member of a union (the grid is named by `label` or `labelledBy`). */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

export type ConnectedVehicleGridProps = DistributiveOmit<
  VehicleCollectionGridProps,
  'onSaveOutcome' | 'onCompareOutcome' | 'onNotify' | 'renderEstimate'
>;

/**
 * VehicleCollectionGrid wired to the page: save and compare outcomes become
 * one status message each (never a repeated message on every card), and each
 * card's estimate slot follows the shared destination. Every homepage
 * collection and the search results render through this one component.
 */
export function ConnectedVehicleGrid(props: ConnectedVehicleGridProps) {
  const intl = useIntl();
  const { notify } = useToast();
  const compare = useCompare();
  const { port } = useDestination();
  const { portName } = useDestinationNames();
  const names = (vehicle: VehicleSummary) => ({ title: vehicleTitle(vehicle), stockId: vehicle.stockId });
  const estimate =
    port === null
      ? intl.formatMessage(destinationMessages.noEstimate)
      : intl.formatMessage(destinationMessages.estimate, { port: portName(port) });

  return (
    <VehicleCollectionGrid
      {...props}
      renderEstimate={() => estimate}
      onSaveOutcome={(outcome, vehicle) => {
        notify({
          tone: 'success',
          message: intl.formatMessage(outcome === 'saved' ? m.saved : m.removed, names(vehicle)),
        });
      }}
      onCompareOutcome={(outcome, vehicle) => {
        if (outcome === 'limitReached') {
          notify({ tone: 'info', message: intl.formatMessage(m.compareFull, { limit: COMPARE_LIMIT }) });
          return;
        }
        notify({
          tone: 'success',
          message:
            outcome === 'added'
              ? intl.formatMessage(m.compareAdded, {
                  ...names(vehicle),
                  // The selection already includes this vehicle when the outcome arrives.
                  count: Math.min(compare.selection.length + 1, COMPARE_LIMIT),
                  limit: COMPARE_LIMIT,
                })
              : intl.formatMessage(m.compareRemoved, names(vehicle)),
        });
      }}
      onNotify={(stockId) => {
        notify({ tone: 'info', message: intl.formatMessage(m.notify, { stockId }) });
      }}
    />
  );
}
