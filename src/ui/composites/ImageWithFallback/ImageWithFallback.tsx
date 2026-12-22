import { ImageOff } from 'lucide-react';
import { useState } from 'react';

import { cx } from '@/ui/internal/cx';
import { Icon } from '@/ui/primitives/Icon';
import styles from './ImageWithFallback.module.css';

export type ImageFit = 'cover' | 'contain';
export type ImageLoading = 'lazy' | 'eager';
export type ImageFetchPriority = 'high' | 'low' | 'auto';

/** One format of the same picture, offered before `src`. The browser takes the first it can show. */
export interface ImageSource {
  /** Media type, for example `image/avif`. */
  readonly type: string;
  readonly srcSet: string;
}

export interface ImageWithFallbackProps {
  /** Image URL. When missing, or when the image fails to load, the fallback shows instead. */
  readonly src?: string | undefined;
  /** Text alternative. Use an empty string for decorative images; the fallback is then hidden from assistive technology too. */
  readonly alt: string;
  /** Intrinsic width in pixels, so the browser can reserve space. */
  readonly width: number;
  /** Intrinsic height in pixels. */
  readonly height: number;
  readonly srcSet?: string | undefined;
  readonly sizes?: string | undefined;
  /** Other formats of the same picture, smallest first. `src` stays the last choice. */
  readonly sources?: readonly ImageSource[] | undefined;
  /** `lazy` (default) for images below the fold; `eager` for the largest above-the-fold image. */
  readonly loading?: ImageLoading | undefined;
  /** Use `high` only for the largest contentful image of the page. */
  readonly fetchPriority?: ImageFetchPriority | undefined;
  /** CSS aspect ratio reserved before the image loads. Defaults to `4 / 3`. */
  readonly ratio?: string | undefined;
  /** Visible text shown when the image is unavailable, for example "Photo not available". */
  readonly fallbackLabel: string;
  /** How the image fills the frame. Defaults to `cover`. */
  readonly fit?: ImageFit | undefined;
  readonly className?: string | undefined;
}

/**
 * Responsive image in a frame that reserves its aspect ratio (no layout
 * shift), with a neutral, labelled fallback for missing or broken photos.
 */
export function ImageWithFallback({
  src,
  alt,
  width,
  height,
  srcSet,
  sizes,
  sources = [],
  loading = 'lazy',
  fetchPriority,
  ratio = '4 / 3',
  fallbackLabel,
  fit = 'cover',
  className,
}: ImageWithFallbackProps) {
  // Remembering which source failed (rather than a boolean) lets a new source try again without an effect.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = src !== undefined && src !== '' && failedSrc !== src;
  const isDecorative = alt === '';
  const image = (
    <img
      className={styles.image}
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading={loading}
      decoding="async"
      {...(srcSet === undefined ? {} : { srcSet })}
      {...(sizes === undefined ? {} : { sizes })}
      {...(fetchPriority === undefined ? {} : { fetchPriority })}
      onError={() => {
        setFailedSrc(src ?? null);
      }}
    />
  );

  return (
    <div className={cx(styles.frame, className)} style={{ aspectRatio: ratio }} data-fit={fit}>
      {showImage ? (
        sources.length === 0 ? (
          image
        ) : (
          <picture className={styles.picture}>
            {sources.map((source) => (
              <source key={source.type} type={source.type} srcSet={source.srcSet} sizes={sizes} />
            ))}
            {image}
          </picture>
        )
      ) : (
        <div className={styles.fallback} aria-hidden={isDecorative || undefined}>
          <Icon icon={ImageOff} size={32} />
          <span className={styles.fallbackLabel}>{fallbackLabel}</span>
        </div>
      )}
    </div>
  );
}
