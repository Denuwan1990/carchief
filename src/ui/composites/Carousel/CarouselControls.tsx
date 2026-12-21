import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';

import { cx } from '@/ui/internal/cx';
import { Icon } from '@/ui/primitives/Icon';
import { IconButton } from '@/ui/primitives/IconButton';
import styles from './CarouselControls.module.css';

export interface CarouselControlsLabels {
  /** Accessible name (and visible text with `showPlayText`) of the play button, for example "Play slideshow". */
  readonly play: string;
  /** Accessible name (and visible text with `showPlayText`) of the pause button, for example "Pause slideshow". */
  readonly pause: string;
  readonly previous: string;
  readonly next: string;
  /** Name of a slide picker, for example `(n, total) => \`Slide ${n} of ${total}\``. */
  readonly slide: (n: number, total: number) => string;
}

export interface CarouselControlsProps {
  /** Current slide, from 0. */
  readonly index: number;
  readonly count: number;
  readonly isPlaying: boolean;
  readonly onTogglePlay: () => void;
  readonly onPrevious: () => void;
  readonly onNext: () => void;
  /** Called with a slide index from a picker. Omit to hide the pickers. */
  readonly onGoTo?: ((index: number) => void) | undefined;
  /** Translated names; the component has no built-in text. */
  readonly labels: CarouselControlsLabels;
  /** Colours for light (default) or dark surfaces, such as over a photo. */
  readonly tone?: 'light' | 'dark' | undefined;
  /** Show "Play" or "Pause" as text next to the icon from 48em. */
  readonly showPlayText?: boolean | undefined;
  readonly className?: string | undefined;
}

/**
 * Pause or play, previous and next, and optional slide pickers for a
 * carousel. The play button is named by the action it performs. Slide
 * pickers mark the current slide with `aria-current` and stay at every
 * width (three 44 px targets fit at 320 px). Without pickers, decorative dots
 * show the position from 48em.
 */
export function CarouselControls({
  index,
  count,
  isPlaying,
  onTogglePlay,
  onPrevious,
  onNext,
  onGoTo,
  labels,
  tone = 'light',
  showPlayText = false,
  className,
}: CarouselControlsProps) {
  const playLabel = isPlaying ? labels.pause : labels.play;
  const slides = Array.from({ length: count }, (_, slide) => slide);

  return (
    <div className={cx(styles.controls, className)} data-surface={tone} data-tone={tone}>
      <button
        type="button"
        className={styles.play}
        aria-label={playLabel}
        data-show-text={showPlayText || undefined}
        onClick={onTogglePlay}
      >
        <Icon icon={isPlaying ? Pause : Play} size={20} />
        {showPlayText && (
          <span className={styles.playText} aria-hidden="true">
            {playLabel}
          </span>
        )}
      </button>
      <IconButton icon={ChevronLeft} label={labels.previous} mirrorInRtl onPress={onPrevious} />
      {onGoTo === undefined ? null : (
        <div className={styles.pickers}>
          {slides.map((slide) => (
            <button
              key={slide}
              type="button"
              className={styles.picker}
              aria-label={labels.slide(slide + 1, count)}
              aria-current={slide === index ? 'true' : undefined}
              onClick={() => {
                onGoTo(slide);
              }}
            >
              <span className={styles.pickerMark} />
            </button>
          ))}
        </div>
      )}
      <div className={styles.dots} aria-hidden="true" data-always={onGoTo === undefined || undefined}>
        {slides.map((slide) => (
          <span key={slide} className={styles.dot} data-current={slide === index || undefined} />
        ))}
      </div>
      <IconButton icon={ChevronRight} label={labels.next} mirrorInRtl onPress={onNext} />
    </div>
  );
}
