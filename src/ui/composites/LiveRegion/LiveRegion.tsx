import { useEffect, useState } from 'react';

import { cx } from '@/ui/internal/cx';
import styles from './LiveRegion.module.css';

export type LiveRegionPoliteness = 'polite' | 'assertive';

export interface LiveRegionProps {
  /** The text to announce. An empty string clears the region. */
  readonly message: string;
  /**
   * `polite` (default) waits for the screen reader to finish; `assertive`
   * interrupts and is only for time-critical messages.
   */
  readonly politeness?: LiveRegionPoliteness | undefined;
  /** Show the message on screen as well. Defaults to false (visually hidden). */
  readonly isVisible?: boolean | undefined;
  /**
   * Change this value (for example increment a counter) to announce the same
   * message again, such as "Added to shortlist" after a second save.
   */
  readonly announcementId?: string | number | undefined;
  readonly className?: string | undefined;
}

/**
 * Status region that is always in the DOM, so screen readers register it
 * before its content changes. Each message is written on an animation frame
 * after the region is cleared, which makes repeated identical messages
 * announce again.
 */
export function LiveRegion({
  message,
  politeness = 'polite',
  isVisible = false,
  announcementId,
  className,
}: LiveRegionProps) {
  const [text, setText] = useState('');

  useEffect(() => {
    let fill = 0;
    const clear = requestAnimationFrame(() => {
      setText('');
      fill = requestAnimationFrame(() => {
        setText(message);
      });
    });
    return () => {
      cancelAnimationFrame(clear);
      cancelAnimationFrame(fill);
    };
  }, [message, announcementId]);

  return (
    <div
      role={politeness === 'assertive' ? 'alert' : 'status'}
      aria-live={politeness}
      aria-atomic="true"
      className={cx(styles.liveRegion, !isVisible && 'cc-visually-hidden', className)}
    >
      {text}
    </div>
  );
}
