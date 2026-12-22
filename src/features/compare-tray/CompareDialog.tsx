import { useId, useRef, type ReactNode } from 'react';
import { useIntl } from 'react-intl';

import { VehiclePrice } from '@/automotive';
import { deriveVehicleStatus, vehicleTitle, type StockId, type VehicleSummary } from '@/domain';
import { Button, ButtonLink, Dialog, EmptyState, LtrIsolate } from '@/ui';

import { destinationMessages, useDestination, useDestinationNames } from '../destination';
import { searchMessages } from '../inventory-search';
import {
  isQuotable,
  similarCarHref,
  useUntilNavigation,
  useVehicleCardText,
  vehicleMessages,
  VehiclePreviewDialog,
  vehicleQuoteHref,
  VehicleTitleButton,
} from '../vehicle-collection';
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
 *
 * The next step comes first: a quote for a vehicle that is available, a
 * similar car for one that is not. A title opens the vehicle preview on top.
 */
export function CompareDialog({ isOpen, onOpenChange, vehicles, onRemove }: CompareDialogProps) {
  const intl = useIntl();
  const text = useVehicleCardText();
  const titleId = useId();
  const tableRef = useRef<HTMLDivElement>(null);
  const [previewId, setPreviewId] = useUntilNavigation<StockId>();
  const previewed = vehicles.find((vehicle) => vehicle.stockId === previewId) ?? null;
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
  const names = (vehicle: VehicleSummary) => ({ title: vehicleTitle(vehicle), stockId: vehicle.stockId });
  const nextStep = (vehicle: VehicleSummary) =>
    isQuotable(vehicle) ? (
      <ButtonLink
        size="sm"
        variant="secondary"
        href={vehicleQuoteHref(vehicle)}
        accessibleName={intl.formatMessage(vehicleMessages.previewQuoteName, names(vehicle))}
      >
        {intl.formatMessage(vehicleMessages.previewQuote)}
      </ButtonLink>
    ) : (
      <ButtonLink
        size="sm"
        variant="outline"
        href={similarCarHref(vehicle)}
        accessibleName={intl.formatMessage(vehicleMessages.findSimilarName, names(vehicle))}
      >
        {intl.formatMessage(vehicleMessages.findSimilar)}
      </ButtonLink>
    );

  const rows: Row[] = [
    { id: 'nextStep', label: intl.formatMessage(m.rowNextStep), value: nextStep },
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

  /** The pressed button goes with its column, so focus moves first: to the next vehicle, or to the dialog. */
  const remove = (vehicle: VehicleSummary) => {
    const index = vehicles.indexOf(vehicle);
    const neighbour = vehicles[index + 1] ?? vehicles[index - 1];
    const target =
      neighbour === undefined
        ? tableRef.current?.closest<HTMLElement>('[role="dialog"]')
        : document.getElementById(`${titleId}-${neighbour.stockId}`);
    target?.focus();
    onRemove(vehicle.stockId);
  };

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
          ref={tableRef}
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
                      <VehicleTitleButton
                        id={`${titleId}-${vehicle.stockId}`}
                        vehicle={vehicle}
                        onOpen={() => {
                          setPreviewId(vehicle.stockId);
                        }}
                      />
                    </span>
                    <Button
                      variant="text"
                      size="sm"
                      accessibleName={intl.formatMessage(m.remove, names(vehicle))}
                      onPress={() => {
                        remove(vehicle);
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
      {/* Inside the comparison, so focus and Escape treat it as the layer on top. */}
      <VehiclePreviewDialog
        vehicle={previewed}
        onClose={() => {
          setPreviewId(null);
        }}
        estimate={estimate}
      />
    </Dialog>
  );
}
