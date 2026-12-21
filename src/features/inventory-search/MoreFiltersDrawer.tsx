import type { LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useIntl } from 'react-intl';

import type { BodyType } from '@/domain';
import { Button, Dialog, Select } from '@/ui';

import { searchMessages as m } from './messages';
import styles from './SearchPanel.module.css';

export interface MoreFiltersDrawerProps {
  /** Filters set in the drawer, shown on the trigger. */
  readonly count: number;
  readonly bodyType: string;
  readonly bodyTypes: readonly BodyType[];
  readonly triggerIcon: LucideIcon;
  readonly onApply: (bodyType: string) => void;
}

/**
 * Secondary filters in a side drawer. The drawer keeps its own draft:
 * Cancel, Escape and the close button discard it; Apply filters runs the
 * search. Focus returns to the trigger on close (Dialog contract).
 * This version carries the body type; the remaining drawer filters come in a later version.
 */
export function MoreFiltersDrawer({
  count,
  bodyType,
  bodyTypes,
  triggerIcon,
  onApply,
}: MoreFiltersDrawerProps) {
  const intl = useIntl();
  const [isOpen, setOpen] = useState(false);
  const [local, setLocal] = useState(bodyType);

  const label =
    count === 0 ? intl.formatMessage(m.moreFilters) : intl.formatMessage(m.moreFiltersCount, { count });

  return (
    <Dialog
      variant="drawer"
      size="sm"
      title={intl.formatMessage(m.drawerTitle)}
      description={intl.formatMessage(m.drawerDescription)}
      closeLabel={intl.formatMessage(m.close)}
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (open) setLocal(bodyType);
        setOpen(open);
      }}
      trigger={
        <Button variant="text" startIcon={triggerIcon}>
          {label}
        </Button>
      }
      footer={(close) => (
        <div className={styles.drawerActions}>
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
            {intl.formatMessage(m.apply)}
          </Button>
        </div>
      )}
    >
      <div className={styles.drawerBody}>
        <Select
          label={intl.formatMessage(m.bodyType)}
          placeholder={intl.formatMessage(m.anyBodyType)}
          options={bodyTypes.map((type) => ({
            value: type,
            label: intl.formatMessage(m.bodyTypeValue, { bodyType: type }),
          }))}
          value={local}
          onChange={setLocal}
        />
        <p className={styles.drawerNote}>{intl.formatMessage(m.drawerLater)}</p>
      </div>
    </Dialog>
  );
}
