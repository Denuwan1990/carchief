import type { ReactNode } from 'react';
import { useIntl } from 'react-intl';

import { VehiclePrice } from '@/automotive';
import { deriveVehicleStatus, vehicleTitle, type StockId, type VehicleSummary } from '@/domain';
import { Button, Dialog, EmptyState, LtrIsolate } from '@/ui';

import { destinationMessages, useDestination, useDestinationNames } from '../destination';
import { searchMessages } from '../inventory-search';
import { useVehicleCardText } from '../vehicle-collection';
import styles from './CompareDialog.module.css';
import { compareTrayMessages as m } from './messages';

export interface CompareDialogProps {
  readonly isOpen: boolean;
  readonly onOpenChange: (isOpen: boolean) => void;
  readonly vehicles: readonly VehicleSummary[];
  readonly onRemove: (stockId: StockId) => void;
}

interface Row {
  readonly id: string;
  readonly label: string;
  readonly value: (vehicle: VehicleSummary) => ReactNode;
}

/**
 * Side-by-side comparison. The table sits in a named, focusable
 * region so keyboard users can scroll it sideways on narrow screens.
 */
export function CompareDialog({ isOpen, onOpenChange, vehicles, onRemove }: CompareDialogProps) {
  const intl = useIntl();
  const text = useVehicleCardText();
  const { port } = useDestination();
  const { portName } = useDestinationNames();
  const estimate =
    port === null
      ? intl.formatMessage(destinationMessages.noEstimate)
      : intl.formatMessage(destinationMessages.estimate, { port: portName(port) });

  const specificationRows = (vehicles[0] === undefined ? [] : text.specifications(vehicles[0])).map(
    (item): Row => ({
      id: item.id,
      label: item.label,
      value: (vehicle) => text.specifications(vehicle).find((spec) => spec.id === item.id)?.value ?? '–',
    }),
  );
  const rows: Row[] = [
    {
      id: 'stockId',
      label: intl.formatMessage(m.rowStockId),
      value: (vehicle) => <LtrIsolate>{vehicle.stockId}</LtrIsolate>,
    },
    {
      id: 'price',
      label: intl.formatMessage(m.rowPrice),
      value: (vehicle) => <VehiclePrice price={text.price(vehicle.price)} />,
    },
    { id: 'estimate', label: intl.formatMessage(m.rowEstimate), value: () => estimate },
    {
      id: 'year',
      label: intl.formatMessage(m.rowYear),
      value: (vehicle) => intl.formatNumber(vehicle.year, { useGrouping: false }),
    },
    {
      id: 'body',
      label: intl.formatMessage(m.rowBody),
      value: (vehicle) => intl.formatMessage(searchMessages.bodyTypeValue, { bodyType: vehicle.bodyType }),
    },
    ...specificationRows,
    {
      id: 'status',
      label: intl.formatMessage(m.rowStatus),
      value: (vehicle) => text.statusLabel(deriveVehicleStatus(vehicle)),
    },
  ];

  return (
    <Dialog
      title={intl.formatMessage(m.dialogTitle)}
      description={intl.formatMessage(m.dialogDescription)}
      closeLabel={intl.formatMessage(m.close)}
      size="lg"
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      {vehicles.length === 0 ? (
        <EmptyState
          title={intl.formatMessage(m.emptyTitle)}
          description={intl.formatMessage(m.emptyDescription)}
        />
      ) : (
        <div
          className={styles.scroller}
          role="region"
          aria-label={intl.formatMessage(m.tableRegion)}
          tabIndex={0}
        >
          <table className={styles.table}>
            <caption className={styles.caption}>
              {intl.formatMessage(m.caption, { count: vehicles.length })}
            </caption>
            <thead>
              <tr>
                <td className={styles.corner} />
                {vehicles.map((vehicle) => (
                  <th key={vehicle.stockId} scope="col" className={styles.columnHeader}>
                    <span className={styles.vehicleTitle}>
                      <bdi>{vehicleTitle(vehicle)}</bdi>
                    </span>
                    <Button
                      variant="text"
                      size="sm"
                      accessibleName={intl.formatMessage(m.remove, {
                        title: vehicleTitle(vehicle),
                        stockId: vehicle.stockId,
                      })}
                      onPress={() => {
                        onRemove(vehicle.stockId);
                      }}
                    >
                      {intl.formatMessage(m.removeShort)}
                    </Button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <th scope="row" className={styles.rowHeader}>
                    {row.label}
                  </th>
                  {vehicles.map((vehicle) => (
                    <td key={vehicle.stockId} className={styles.cell}>
                      {row.value(vehicle)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Dialog>
  );
}
