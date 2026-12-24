import type { LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useIntl } from 'react-intl';

import { discountBands, mileageStepsKm, type SearchCatalogue } from '@/domain';
import { Button, Checkbox, CheckboxGroup, Dialog, Select } from '@/ui';

import { useToast } from '../announcements';
import { useIsSlow } from '../inventory';
import { useUntilNavigation, vehicleMessages as v } from '../vehicle-collection';
import { filterMessages as f } from './filterMessages';
import { searchMessages as m } from './messages';
import { clearDrawer, countDrawerFilters, type DrawerDraft } from './searchDraft';
import styles from './SearchPanel.module.css';
import { useCountryName } from '../locale';

export interface MoreFiltersDrawerProps {
  /** The drawer fields of the panel draft. The drawer edits its own copy until Show vehicles. */
  readonly value: DrawerDraft;
  /** Options in stock (only values that exist are offered). */
  readonly catalogue: SearchCatalogue;
  /** Counts the vehicles the edited filters would match, so the footer can say what Apply will show. */
  readonly countMatches: (draft: DrawerDraft, signal: AbortSignal) => Promise<number>;
  readonly onApply: (draft: DrawerDraft) => void;
  readonly triggerIcon: LucideIcon;
}

type ListField = 'fuels' | 'transmissions' | 'colours' | 'steerings' | 'sourceCountries' | 'stockLocations';

/**
 * Secondary filters in a side drawer. The drawer keeps its own draft:
 * Cancel, Escape and the close button discard it; Show vehicles applies it.
 * Clear filters empties the drawer without applying. The footer button and a
 * polite status say how many vehicles the edited filters match; an older count
 * that arrives late is ignored. Focus returns to the trigger on close.
 */
export function MoreFiltersDrawer({
  value,
  catalogue,
  countMatches,
  onApply,
  triggerIcon,
}: MoreFiltersDrawerProps) {
  const intl = useIntl();
  const { dismissPassing } = useToast();
  const countryName = useCountryName();
  const [opened, setOpened] = useUntilNavigation<true>();
  const isOpen = opened === true;
  const [local, setLocal] = useState(value);
  /** The last count, and the filters that it belongs to. */
  const [counted, setCounted] = useState<{ draft: DrawerDraft; count: number | null } | null>(null);
  // The last count stays for a moment only: it does not belong to the filters above it.
  const isSlow = useIsSlow(isOpen && counted?.draft !== local);
  const matches = isSlow ? null : (counted?.count ?? null);

  useEffect(() => {
    if (!isOpen) return undefined;
    const controller = new AbortController();
    countMatches(local, controller.signal).then(
      (count) => {
        if (!controller.signal.aborted) setCounted({ draft: local, count });
      },
      () => {
        // A failed or cancelled count leaves the generic label; Apply still works.
        if (!controller.signal.aborted) setCounted({ draft: local, count: null });
      },
    );
    return () => {
      controller.abort();
    };
  }, [isOpen, local, countMatches]);

  const applied = countDrawerFilters(value);
  const label =
    applied === 0
      ? intl.formatMessage(m.moreFilters)
      : intl.formatMessage(m.moreFiltersCount, { count: applied });

  /** Adds or removes one value, keeping the option order. */
  const toggle = (field: ListField, order: readonly string[], option: string, isSelected: boolean) => {
    setLocal((current) => ({
      ...current,
      [field]: order.filter((entry) => (entry === option ? isSelected : current[field].includes(entry))),
    }));
  };

  const group = (field: ListField, legend: string, options: { value: string; label: string }[]) => {
    if (options.length === 0) return null;
    const order = options.map((option) => option.value);
    return (
      <CheckboxGroup label={legend} columns={2}>
        {options.map((option) => (
          <Checkbox
            key={option.value}
            value={option.value}
            isSelected={local[field].includes(option.value)}
            onChange={(isSelected) => {
              toggle(field, order, option.value, isSelected);
            }}
          >
            {option.label}
          </Checkbox>
        ))}
      </CheckboxGroup>
    );
  };

  return (
    <Dialog
      variant="drawer"
      size="sm"
      title={intl.formatMessage(m.drawerTitle)}
      description={intl.formatMessage(f.description)}
      closeLabel={intl.formatMessage(m.close)}
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (open) {
          dismissPassing();
          setLocal(value);
          setCounted(null);
        }
        setOpened(open ? true : null);
      }}
      trigger={
        <Button variant="text" startIcon={triggerIcon}>
          {label}
        </Button>
      }
      footer={(close) => (
        <div className={styles.drawerFooter}>
          <p role="status" className={styles.drawerStatus}>
            {matches === null ? '' : intl.formatMessage(f.matches, { count: matches })}
          </p>
          <div className={styles.drawerActions}>
            <Button
              variant="text"
              onPress={() => {
                setLocal(clearDrawer());
              }}
            >
              {intl.formatMessage(f.clearFilters)}
            </Button>
            <Button variant="outline" onPress={close}>
              {intl.formatMessage(m.cancel)}
            </Button>
            <Button
              variant="primary"
              onPress={() => {
                close();
                onApply(local);
              }}
            >
              {matches === null
                ? intl.formatMessage(f.counting)
                : intl.formatMessage(f.show, { count: matches })}
            </Button>
          </div>
        </div>
      )}
    >
      <div className={styles.drawerBody}>
        <Select
          label={intl.formatMessage(m.bodyType)}
          placeholder={intl.formatMessage(m.anyBodyType)}
          options={catalogue.bodyTypes.map(({ bodyType }) => ({
            value: bodyType,
            label: intl.formatMessage(m.bodyTypeValue, { bodyType }),
          }))}
          value={local.bodyType}
          onChange={(bodyType) => {
            setLocal((current) => ({ ...current, bodyType }));
          }}
        />
        {group(
          'fuels',
          intl.formatMessage(f.fuel),
          catalogue.fuels.map((option) => ({
            value: option.value,
            label: intl.formatMessage(v.fuelValue, { fuel: option.value }),
          })),
        )}
        {group(
          'transmissions',
          intl.formatMessage(f.transmission),
          catalogue.transmissions.map((option) => ({
            value: option.value,
            label: intl.formatMessage(v.transmissionValue, { transmission: option.value }),
          })),
        )}
        <Select
          label={intl.formatMessage(f.mileage)}
          placeholder={intl.formatMessage(f.anyMileage)}
          options={mileageStepsKm.map((km) => ({
            value: String(km),
            label: intl.formatMessage(f.mileageUpTo, { km }),
          }))}
          value={local.mileageMax}
          onChange={(mileageMax) => {
            setLocal((current) => ({ ...current, mileageMax }));
          }}
        />
        {group(
          'colours',
          intl.formatMessage(f.colour),
          catalogue.colours.map((option) => ({
            value: option.value,
            label: intl.formatMessage(v.colourValue, { colour: option.value }),
          })),
        )}
        {group(
          'steerings',
          intl.formatMessage(f.steering),
          catalogue.steerings.map((option) => ({
            value: option.value,
            label: intl.formatMessage(v.steeringValue, { steering: option.value }),
          })),
        )}
        <Select
          label={intl.formatMessage(f.discount)}
          placeholder={intl.formatMessage(f.anyDiscount)}
          options={discountBands.map((band) => ({
            value: band,
            label: intl.formatMessage(f.discountBand, { band }),
          }))}
          value={local.discount}
          onChange={(discount) => {
            setLocal((current) => ({ ...current, discount }));
          }}
        />
        {group(
          'sourceCountries',
          intl.formatMessage(f.sourceCountry),
          catalogue.sourceCountries
            .map((option) => ({ value: option.value, label: countryName(option.value) }))
            .sort((a, b) => a.label.localeCompare(b.label, intl.locale)),
        )}
        {group(
          'stockLocations',
          intl.formatMessage(f.stockLocation),
          catalogue.stockLocations
            .map((option) => ({ value: option.value, label: countryName(option.value) }))
            .sort((a, b) => a.label.localeCompare(b.label, intl.locale)),
        )}
      </div>
    </Dialog>
  );
}
