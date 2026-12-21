import { useEffect, useState, type FocusEvent } from 'react';

export interface UseCarouselOptions {
  /** Number of slides. */
  readonly count: number;
  /** Delay between automatic slide changes, in milliseconds. */
  readonly intervalMs: number;
  /** When true the carousel never starts playing by itself (use `usePrefersReducedMotion`). */
  readonly isReducedMotion: boolean;
}

/** Spread on the carousel root: hover and focus inside pause rotation temporarily. */
export interface CarouselRootProps {
  readonly onPointerEnter: () => void;
  readonly onPointerLeave: () => void;
  readonly onFocus: () => void;
  readonly onBlur: (event: FocusEvent<HTMLElement>) => void;
}

export interface CarouselState {
  /** Index of the current slide, from 0. */
  readonly index: number;
  /** Whether the visitor's choice is to rotate (it still pauses during hover and focus). */
  readonly isPlaying: boolean;
  readonly play: () => void;
  readonly pause: () => void;
  readonly togglePlay: () => void;
  /** Next slide (wraps). Stops playback. */
  readonly next: () => void;
  /** Previous slide (wraps). Stops playback. */
  readonly previous: () => void;
  /** Go to a slide. Stops playback. */
  readonly goTo: (index: number) => void;
  readonly rootProps: CarouselRootProps;
}

function wrap(index: number, count: number): number {
  if (count <= 0) return 0;
  return ((index % count) + count) % count;
}

/**
 * State for an auto-rotating carousel that follows WCAG 2.2.2 (Pause, Stop,
 * Hide): rotation can be paused, stops for good when the visitor navigates,
 * pauses while the pointer is over the carousel or focus is inside it, and
 * never starts under reduced motion.
 */
export function useCarousel({ count, intervalMs, isReducedMotion }: UseCarouselOptions): CarouselState {
  const [rawIndex, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(!isReducedMotion);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocusWithin, setHasFocusWithin] = useState(false);
  const [previousReducedMotion, setPreviousReducedMotion] = useState(isReducedMotion);

  // Turning reduced motion on stops rotation (state adjusted during render, not in an effect).
  if (previousReducedMotion !== isReducedMotion) {
    setPreviousReducedMotion(isReducedMotion);
    if (isReducedMotion) setIsPlaying(false);
  }

  const index = wrap(rawIndex, count);
  const isRotating = isPlaying && !isHovered && !hasFocusWithin && count > 1;

  useEffect(() => {
    if (!isRotating) return undefined;
    const timer = window.setInterval(() => {
      setIndex((current) => wrap(current + 1, count));
    }, intervalMs);
    return () => {
      window.clearInterval(timer);
    };
  }, [isRotating, intervalMs, count]);

  const goTo = (target: number) => {
    setIsPlaying(false);
    setIndex(wrap(target, count));
  };

  return {
    index,
    isPlaying,
    play: () => {
      setIsPlaying(true);
    },
    pause: () => {
      setIsPlaying(false);
    },
    togglePlay: () => {
      setIsPlaying((current) => !current);
    },
    next: () => {
      goTo(index + 1);
    },
    previous: () => {
      goTo(index - 1);
    },
    goTo,
    rootProps: {
      onPointerEnter: () => {
        setIsHovered(true);
      },
      onPointerLeave: () => {
        setIsHovered(false);
      },
      onFocus: () => {
        setHasFocusWithin(true);
      },
      onBlur: (event) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node && event.currentTarget.contains(next))) setHasFocusWithin(false);
      },
    },
  };
}
