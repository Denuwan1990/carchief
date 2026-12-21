import { ChevronDown } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import { useMediaQuery } from '@/ui/internal/useMediaQuery';
import { Icon } from '@/ui/primitives/Icon';
import styles from './Accordion.module.css';

export interface AccordionItem {
  /** Stable id, unique within the accordion. */
  readonly id: string;
  /** Visible heading text; it names the button and the content region. */
  readonly title: ReactNode;
  readonly content: ReactNode;
}

export interface AccordionProps {
  readonly items: readonly AccordionItem[];
  /** Heading level of each title, matching the page outline. Defaults to 3. */
  readonly headingLevel?: 2 | 3 | 4 | undefined;
  /**
   * From this breakpoint (`md` is 48em) the items render as plain headings with
   * their content always visible, for example footer link groups.
   */
  readonly staticFrom?: 'md' | undefined;
  /** Colours for light (default) or dark surfaces. */
  readonly tone?: 'light' | 'dark' | undefined;
  readonly className?: string | undefined;
}

const WIDE_QUERY = '(width >= 48em)';

/**
 * Disclosure list: each title is a button inside a heading that shows and
 * hides its content. Several items can be open at once. With `staticFrom`
 * the accordion becomes a plain list of headed sections on wider screens.
 */
export function Accordion({
  items,
  headingLevel = 3,
  staticFrom,
  tone = 'light',
  className,
}: AccordionProps) {
  const baseId = useId();
  const isWide = useMediaQuery(WIDE_QUERY);
  const isStatic = staticFrom === 'md' && isWide;
  const [openIds, setOpenIds] = useState<ReadonlySet<string>>(() => new Set());
  const Heading = `h${String(headingLevel)}` as 'h2' | 'h3' | 'h4';

  const toggle = (id: string) => {
    setOpenIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className={cx(styles.accordion, className)} data-tone={tone} data-static={isStatic || undefined}>
      {items.map((item) => {
        if (isStatic) {
          return (
            <div key={item.id} className={styles.item}>
              <Heading className={styles.heading}>
                <span className={styles.staticTitle}>{item.title}</span>
              </Heading>
              <div className={styles.content}>{item.content}</div>
            </div>
          );
        }
        const buttonId = `${baseId}-${item.id}-button`;
        const regionId = `${baseId}-${item.id}-region`;
        const isOpen = openIds.has(item.id);
        return (
          <div key={item.id} className={styles.item}>
            <Heading className={styles.heading}>
              <button
                id={buttonId}
                type="button"
                className={styles.button}
                aria-expanded={isOpen}
                aria-controls={regionId}
                onClick={() => {
                  toggle(item.id);
                }}
              >
                <span className={styles.title}>{item.title}</span>
                <Icon icon={ChevronDown} size={20} className={styles.chevron} />
              </button>
            </Heading>
            <div
              id={regionId}
              role="region"
              aria-labelledby={buttonId}
              className={styles.content}
              hidden={!isOpen}
            >
              {item.content}
            </div>
          </div>
        );
      })}
    </div>
  );
}
