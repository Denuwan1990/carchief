import { ChevronUp, GitCompareArrows, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ReactNode, type Ref } from 'react';

import type { StockId } from '@/domain';
import { Button, Icon, IconButton, LtrIsolate, useMediaQuery } from '@/ui';

import styles from './CompareTray.module.css';

export interface CompareTrayItem {
  readonly stockId: StockId;
  /** Display name, for example "2024 Suzuki Swift Hybrid MZ", or why there is none. Identity comes from the stock ID. */
  readonly title: string;
}

export interface CompareTrayText {
  /** Accessible name of the tray region, for example "Vehicle comparison". */
  readonly label: string;
  /** Visible title, for example "Compare". */
  readonly title: string;
  /** Visible count, for example "2 of 3 selected". */
  readonly count: string;
  /** The single collection-level line shown when the comparison is full. */
  readonly limit?: string | undefined;
  readonly remove: (item: CompareTrayItem) => string;
  readonly clear: string;
  readonly compareNow: string;
  /** Name of the phone toggle that shows the list, for example "Show compared vehicles". */
  readonly showList: string;
}

export interface CompareTrayProps {
  readonly items: readonly CompareTrayItem[];
  readonly text: CompareTrayText;
  /** A problem with the list, for example a failed load with Try again. Visible when a phone hides the list. */
  readonly notice?: ReactNode;
  readonly onRemove: (stockId: StockId) => void;
  readonly onClear: () => void;
  readonly onCompare: () => void;
  /** The tray root, for sticky-surface registration. */
  readonly ref?: Ref<HTMLElement> | undefined;
  /** Lets other controls move focus to the tray, which then accepts programmatic focus. */
  readonly id?: string | undefined;
}

const WIDE_QUERY = '(width >= 48em)';

/**
 * Fixed comparison tray for up to three vehicles. It is a named region
 * with a pre-rendered status line, so the "full" message is announced once at
 * collection level instead of on every card. Below 48em it collapses to a
 * one-line summary with a toggle; the list scrolls inside at most half the
 * viewport. After a removal, focus moves to the next remove button.
 */
export function CompareTray({
  items,
  text,
  notice,
  onRemove,
  onClear,
  onCompare,
  ref,
  id,
}: CompareTrayProps) {
  const listId = useId();
  const isWide = useMediaQuery(WIDE_QUERY);
  const [isExpanded, setIsExpanded] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const pendingFocus = useRef<number | null>(null);
  const showList = isWide || isExpanded;

  useEffect(() => {
    const index = pendingFocus.current;
    if (index === null) return;
    pendingFocus.current = null;
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>('[data-remove-wrapper] button');
    if (buttons === undefined || buttons.length === 0) return;
    buttons[Math.min(index, buttons.length - 1)]?.focus();
  }, [items]);

  return (
    <section
      ref={ref}
      id={id}
      tabIndex={id === undefined ? undefined : -1}
      aria-label={text.label}
      className={styles.tray}
      data-expanded={showList || undefined}
    >
      <div className={styles.inner}>
        {notice !== undefined && notice !== null && <div className={styles.notice}>{notice}</div>}
        <div className={styles.summary}>
          <p className={styles.heading}>
            <Icon icon={GitCompareArrows} size={20} />
            <span>{text.title}</span> <span className={styles.count}>{text.count}</span>
          </p>
          {!isWide && (
            <button
              type="button"
              className={styles.toggle}
              aria-expanded={isExpanded}
              aria-controls={listId}
              aria-label={text.showList}
              onClick={() => {
                setIsExpanded((current) => !current);
              }}
            >
              <Icon icon={ChevronUp} size={20} className={styles.chevron} />
            </button>
          )}
        </div>
        <p role="status" className={styles.limit}>
          {text.limit}
        </p>
        {showList && (
          <ul ref={listRef} id={listId} className={styles.list}>
            {items.map((item, index) => (
              <li key={item.stockId} className={styles.item}>
                <span className={styles.itemText}>
                  <LtrIsolate className={styles.stockId}>{item.stockId}</LtrIsolate>
                  <bdi className={styles.title}>{item.title}</bdi>
                </span>
                <span data-remove-wrapper="" className={styles.remove}>
                  <IconButton
                    icon={X}
                    size="sm"
                    variant="ghost"
                    label={text.remove(item)}
                    onPress={() => {
                      pendingFocus.current = index;
                      onRemove(item.stockId);
                    }}
                  />
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className={styles.actions}>
          <Button variant="outline" size="sm" onPress={onClear}>
            {text.clear}
          </Button>
          <Button variant="secondary" size="sm" startIcon={GitCompareArrows} onPress={onCompare}>
            {text.compareNow}
          </Button>
        </div>
      </div>
    </section>
  );
}
