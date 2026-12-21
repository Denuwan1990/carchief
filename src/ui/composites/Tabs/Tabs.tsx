import type { ReactNode } from 'react';
import { Tab, TabList, TabPanel, Tabs as AriaTabs } from 'react-aria-components';

import { cx } from '@/ui/internal/cx';
import styles from './Tabs.module.css';

export interface TabsItem {
  /** Stable id, unique within the tab set. */
  readonly id: string;
  /** Visible tab label; it also names the panel. */
  readonly label: ReactNode;
  readonly content: ReactNode;
}

export interface TabsProps {
  /** Accessible name of the tab list, for example "Source country". */
  readonly label: string;
  readonly items: readonly TabsItem[];
  /** The tab selected first. Defaults to the first item. */
  readonly defaultSelectedId?: string | undefined;
  readonly className?: string | undefined;
}

/**
 * Horizontal tabs built on React Aria. Arrow keys move between tabs (reversed
 * in right-to-left languages), Home and End jump to the first and last tab,
 * and Tab moves into the selected panel. The tab list scrolls sideways on
 * narrow screens instead of widening the page.
 */
export function Tabs({ label, items, defaultSelectedId, className }: TabsProps) {
  return (
    <AriaTabs
      className={cx(styles.tabs, className)}
      {...(defaultSelectedId === undefined ? {} : { defaultSelectedKey: defaultSelectedId })}
    >
      <TabList aria-label={label} className={cx(styles.list)}>
        {items.map((item) => (
          <Tab key={item.id} id={item.id} className={cx(styles.tab)}>
            {item.label}
          </Tab>
        ))}
      </TabList>
      {items.map((item) => (
        <TabPanel key={item.id} id={item.id} className={cx(styles.panel)}>
          {item.content}
        </TabPanel>
      ))}
    </AriaTabs>
  );
}
