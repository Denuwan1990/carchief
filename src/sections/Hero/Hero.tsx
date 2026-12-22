import { useState } from 'react';
import { useIntl } from 'react-intl';

import { useDestination, useDestinationNames } from '@/features/destination';
import {
  ButtonLink,
  CarouselControls,
  Container,
  LiveRegion,
  Surface,
  useCarousel,
  usePrefersReducedMotion,
} from '@/ui';

import { guideHref } from '../guides';
import { quoteHref, sourcingHref } from '../infoPages';
import { heroMessages as m, navMessages } from '../messages';
import styles from './Hero.module.css';
import { HeroPhoto, type HeroPicture } from './HeroPhoto';
import { HeroIllustration, type HeroIllustrationKind } from './HeroIllustration';

interface Slide {
  readonly id: HeroIllustrationKind;
  readonly title: string;
  readonly support: string;
  readonly primary: { readonly label: string; readonly href: string };
  readonly secondary: { readonly label: string; readonly href: string };
  readonly extra?: { readonly label: string; readonly href: string } | undefined;
}

/** A picture for each story. A story without one keeps its drawing. */
export type HeroPhotos = Readonly<Partial<Record<HeroIllustrationKind, HeroPicture>>>;

export interface HeroProps {
  readonly photos?: HeroPhotos | undefined;
}

/**
 * Three hero stories in one grid cell, so the height never
 * changes. Rotation pauses on hover and focus, can be paused, stops when the
 * visitor moves it, and never starts under reduced motion. Inactive slides
 * are inert. The page's h1 is visually hidden; the search panel below never rotates.
 */
export function Hero({ photos = {} }: HeroProps) {
  const intl = useIntl();
  const { port } = useDestination();
  const { portName } = useDestinationNames();
  const isReducedMotion = usePrefersReducedMotion();
  const [announcement, setAnnouncement] = useState('');

  const slides: Slide[] = [
    {
      id: 'stock',
      title: intl.formatMessage(m.s1Title),
      support: intl.formatMessage(m.s1Support),
      primary: { label: intl.formatMessage(m.browse), href: '/?browse=all' },
      secondary: { label: intl.formatMessage(m.requestQuote), href: quoteHref },
    },
    {
      id: 'market',
      title: intl.formatMessage(m.s2Title),
      support: intl.formatMessage(m.s2Support),
      primary: { label: intl.formatMessage(m.exploreStock), href: '/?browse=all' },
      secondary: { label: intl.formatMessage(m.getQuote), href: quoteHref },
      extra: { label: intl.formatMessage(m.cantFind), href: sourcingHref },
    },
    {
      id: 'port',
      title: intl.formatMessage(m.s3Title),
      support: intl.formatMessage(m.s3Support, { port: port === null ? 'none' : portName(port) }),
      primary: { label: intl.formatMessage(m.browse), href: '/?browse=all' },
      secondary: { label: intl.formatMessage(navMessages.shippingGuide), href: guideHref('shipping') },
    },
  ];
  const carousel = useCarousel({ count: slides.length, intervalMs: 8000, isReducedMotion });
  const position = (index: number) => intl.formatMessage(m.slide, { n: index + 1, total: slides.length });
  const announce = (index: number) => {
    const target = (index + slides.length) % slides.length;
    setAnnouncement(`${position(target)}: ${slides[target]?.title ?? ''}`);
  };

  return (
    <Surface
      as="section"
      tone="dark"
      aria-roledescription={intl.formatMessage(m.carousel)}
      aria-label={intl.formatMessage(m.region)}
      className={styles.hero}
      {...carousel.rootProps}
    >
      <h1 className="cc-visually-hidden">{intl.formatMessage(m.h1)}</h1>
      <Container className={styles.inner}>
        <div className={styles.stage}>
          {slides.map((slide, index) => {
            const isCurrent = index === carousel.index;
            const picture = photos[slide.id];
            const drawing = (
              <div className={styles.art}>
                <HeroIllustration kind={slide.id} />
              </div>
            );
            return (
              <div
                key={slide.id}
                role="group"
                aria-roledescription={intl.formatMessage(m.slideRole)}
                aria-label={position(index)}
                className={styles.slide}
                data-current={isCurrent || undefined}
                inert={!isCurrent}
                aria-hidden={!isCurrent}
              >
                <div className={styles.copy}>
                  <p className={styles.title}>{slide.title}</p>
                  <p className={styles.support}>{slide.support}</p>
                  <div className={styles.actions}>
                    <ButtonLink variant="secondary" href={slide.primary.href}>
                      {slide.primary.label}
                    </ButtonLink>
                    <ButtonLink variant="outline" href={slide.secondary.href}>
                      {slide.secondary.label}
                    </ButtonLink>
                  </div>
                  {slide.extra && (
                    <ButtonLink variant="text" href={slide.extra.href} className={styles.extra}>
                      {slide.extra.label}
                    </ButtonLink>
                  )}
                </div>
                {picture ? (
                  <HeroPhoto
                    picture={picture}
                    subject={slide.id === 'port' ? 'ship' : 'vehicles'}
                    isFirst={index === 0}
                    note={intl.formatMessage(slide.id === 'port' ? m.photoNote : m.vehiclesNote)}
                    fallback={drawing}
                  />
                ) : (
                  drawing
                )}
              </div>
            );
          })}
        </div>
        <CarouselControls
          tone="dark"
          showPlayText
          className={styles.controls}
          index={carousel.index}
          count={slides.length}
          isPlaying={carousel.isPlaying}
          onTogglePlay={carousel.togglePlay}
          onPrevious={() => {
            announce(carousel.index - 1);
            carousel.previous();
          }}
          onNext={() => {
            announce(carousel.index + 1);
            carousel.next();
          }}
          onGoTo={(index) => {
            announce(index);
            carousel.goTo(index);
          }}
          labels={{
            play: intl.formatMessage(m.play),
            pause: intl.formatMessage(m.pause),
            previous: intl.formatMessage(m.previous),
            next: intl.formatMessage(m.next),
            slide: (n, total) =>
              `${intl.formatMessage(m.slide, { n, total })}: ${slides[n - 1]?.title ?? ''}`,
          }}
        />
        <LiveRegion message={announcement} />
      </Container>
    </Surface>
  );
}
