import { useState } from 'react';
import { useIntl } from 'react-intl';

import { CarouselControls, Container, Surface, useCarousel, usePrefersReducedMotion } from '@/ui';

import styles from './AnnouncementBar.module.css';
import { announcementMessages as m } from './messages';

const announcements = [
  [m.one, m.oneShort],
  [m.two, m.twoShort],
  [m.three, m.threeShort],
  [m.four, m.fourShort],
] as const;

/**
 * One announcement at a time with its own pause, previous and next
 * (WCAG 2.2.2). All messages share one grid cell, so the bar keeps the height
 * of the tallest and the page never jumps. Screen readers hear a change only
 * after the visitor moves it.
 */
export function AnnouncementBar() {
  const intl = useIntl();
  const isReducedMotion = usePrefersReducedMotion();
  const carousel = useCarousel({ count: announcements.length, intervalMs: 6000, isReducedMotion });
  const [isManual, setIsManual] = useState(false);
  const total = announcements.length;
  const current = announcements[carousel.index] ?? announcements[0];

  return (
    <Surface
      as="section"
      tone="dark"
      aria-label={intl.formatMessage(m.region)}
      className={styles.bar}
      {...carousel.rootProps}
    >
      <Container className={styles.inner}>
        <div className={styles.messages}>
          <p className="cc-visually-hidden" aria-live={isManual ? 'polite' : 'off'} aria-atomic="true">
            {intl.formatMessage(m.position, {
              n: carousel.index + 1,
              total,
              text: intl.formatMessage(current[0]),
            })}
          </p>
          <div className={styles.stack} aria-hidden="true">
            {announcements.map(([long, short], index) => (
              <p
                key={long.id}
                className={styles.message}
                data-current={index === carousel.index || undefined}
              >
                <span className={styles.short}>{intl.formatMessage(short)}</span>
                <span className={styles.long}>{intl.formatMessage(long)}</span>
              </p>
            ))}
          </div>
        </div>
        <CarouselControls
          tone="dark"
          index={carousel.index}
          count={total}
          isPlaying={carousel.isPlaying}
          onTogglePlay={carousel.togglePlay}
          onPrevious={() => {
            setIsManual(true);
            carousel.previous();
          }}
          onNext={() => {
            setIsManual(true);
            carousel.next();
          }}
          labels={{
            play: intl.formatMessage(m.play),
            pause: intl.formatMessage(m.pause),
            previous: intl.formatMessage(m.previous),
            next: intl.formatMessage(m.next),
            slide: (n, count) => intl.formatMessage(m.slide, { n, total: count }),
          }}
        />
      </Container>
    </Surface>
  );
}
