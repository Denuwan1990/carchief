import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link as AriaLink } from 'react-aria-components';

import { cx } from '@/ui/internal/cx';
import { Icon } from '@/ui/primitives/Icon';
import styles from './Pagination.module.css';

export interface PaginationProps {
  /** Name of the navigation landmark, for example "Results pages". */
  readonly label: string;
  /** Current 1-based page. */
  readonly page: number;
  readonly pageCount: number;
  /** URL of a page. Links stay real links: they can be opened in a new tab and shared. */
  readonly hrefFor: (page: number) => string;
  readonly previousLabel: string;
  readonly nextLabel: string;
  /** Accessible name of a page link, for example "Page 3". The visible text is the number. */
  readonly pageLabel: (page: number) => string;
  /** Called when a page link is pressed, for example to move focus to the results heading. */
  readonly onNavigate?: ((page: number) => void) | undefined;
  readonly className?: string | undefined;
}

export type PageItem = number | 'gap';

/** Page numbers to show: all of them up to seven, otherwise first, last and the current page's neighbours. */
export function pageItems(page: number, pageCount: number): PageItem[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, index) => index + 1);
  const near = new Set([1, pageCount, page - 1, page, page + 1]);
  if (page <= 2) near.add(3);
  if (page >= pageCount - 1) near.add(pageCount - 2);
  const pages = [...near].filter((value) => value >= 1 && value <= pageCount).sort((a, b) => a - b);
  return pages.flatMap((value, index) => {
    const previous = pages[index - 1];
    return previous !== undefined && value - previous > 1 ? (['gap', value] as PageItem[]) : [value];
  });
}

/**
 * Page links for a long list. A `<nav>` landmark of links: the current page
 * carries `aria-current="page"`; Previous and Next are left out at the ends,
 * rather than shown disabled. Arrows mirror in right-to-left text. Renders
 * nothing when everything fits on one page.
 */
export function Pagination({
  label,
  page,
  pageCount,
  hrefFor,
  previousLabel,
  nextLabel,
  pageLabel,
  onNavigate,
  className,
}: PaginationProps) {
  if (pageCount <= 1) return null;
  const press = (target: number) => () => onNavigate?.(target);

  return (
    <nav aria-label={label} className={cx(styles.pagination, className)}>
      <ul className={styles.list}>
        {page > 1 && (
          <li>
            <AriaLink className={cx(styles.step)} href={hrefFor(page - 1)} onPress={press(page - 1)}>
              <Icon icon={ChevronLeft} size={20} mirrorInRtl />
              <span>{previousLabel}</span>
            </AriaLink>
          </li>
        )}
        {pageItems(page, pageCount).map((item, index) =>
          item === 'gap' ? (
            // The ellipsis is drawn by CSS: it is decoration, and the list names every page link.
            <li key={`gap-${String(index)}`} className={styles.gap} aria-hidden="true" />
          ) : (
            <li key={item}>
              <AriaLink
                className={cx(styles.page)}
                href={hrefFor(item)}
                aria-label={pageLabel(item)}
                {...(item === page ? { 'aria-current': 'page' as const } : {})}
                onPress={press(item)}
              >
                {item}
              </AriaLink>
            </li>
          ),
        )}
        {page < pageCount && (
          <li>
            <AriaLink className={cx(styles.step)} href={hrefFor(page + 1)} onPress={press(page + 1)}>
              <span>{nextLabel}</span>
              <Icon icon={ChevronRight} size={20} mirrorInRtl />
            </AriaLink>
          </li>
        )}
      </ul>
    </nav>
  );
}
