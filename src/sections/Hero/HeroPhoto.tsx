import { useState, type ReactNode } from 'react';

import styles from './Hero.module.css';

/** A picture for a hero slide. The app passes it in, with its sizes and formats. */
export interface HeroPicture {
  readonly src: string;
  readonly srcSet?: string | undefined;
  readonly sources?: readonly { readonly type: string; readonly srcSet: string }[] | undefined;
  readonly width: number;
  readonly height: number;
}

export interface HeroPhotoProps {
  readonly picture: HeroPicture;
  /** What the picture shows. It decides the placement, so that a row of cars is never cut. */
  readonly subject: 'ship' | 'vehicles';
  /** The first slide is on screen from the start, so its picture gets priority over the others. */
  readonly isFirst: boolean;
  /** Visible label, so the picture is not read as a real place, a route or stock for sale. */
  readonly note: string;
  /** Shown instead when the picture cannot load. */
  readonly fallback: ReactNode;
}

/** The drawn width of each placement in Hero.module.css. */
const sizes = {
  ship: '(width >= 120em) 72rem, (width >= 48em) 60vw, 100vw',
  vehicles: '(width >= 120em) 79.2rem, (width >= 48em) 66vw, 100vw',
} as const;

/**
 * One transparent pixel, in place of a download. Phones show the words only, so
 * they get it. It is also the plain image, because Safari downloads that one
 * before React has placed it beside its sources.
 */
const nothing = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/**
 * Decorative picture behind the end of a slide. It fills the hero without
 * adding height, and fades into the hero colour towards the text.
 */
export function HeroPhoto({ picture, subject, isFirst, note, fallback }: HeroPhotoProps) {
  const [hasFailed, setHasFailed] = useState(false);
  if (hasFailed) return fallback;
  return (
    <div className={styles.photo} data-subject={subject}>
      <picture>
        <source media="(width < 48em)" srcSet={nothing} />
        {picture.sources?.map((source) => (
          <source key={source.type} type={source.type} srcSet={source.srcSet} sizes={sizes[subject]} />
        ))}
        <source srcSet={picture.srcSet ?? picture.src} sizes={sizes[subject]} />
        <img
          src={nothing}
          alt=""
          width={picture.width}
          height={picture.height}
          loading={isFirst ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={isFirst ? 'high' : 'low'}
          onError={() => {
            setHasFailed(true);
          }}
        />
      </picture>
      <p className={styles.photoNote}>{note}</p>
    </div>
  );
}
