import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useCarousel, type UseCarouselOptions } from './useCarousel';

/*
 * Timer rules run on fake timers, so interaction is driven with act and fireEvent
 * (user-event waits on real timers that the fake clock never advances).
 */
beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

const options: UseCarouselOptions = { count: 3, intervalMs: 8000, isReducedMotion: false };

describe('useCarousel', () => {
  it('auto-advances after each interval and wraps around', () => {
    const { result } = renderHook(() => useCarousel(options));
    expect(result.current.isPlaying).toBe(true);
    expect(result.current.index).toBe(0);
    advance(7999);
    expect(result.current.index).toBe(0);
    advance(1);
    expect(result.current.index).toBe(1);
    advance(8000);
    advance(8000);
    expect(result.current.index).toBe(0);
  });

  it('stops advancing when paused and resumes when played', () => {
    const { result } = renderHook(() => useCarousel(options));
    act(() => {
      result.current.pause();
    });
    expect(result.current.isPlaying).toBe(false);
    advance(24000);
    expect(result.current.index).toBe(0);
    act(() => {
      result.current.togglePlay();
    });
    expect(result.current.isPlaying).toBe(true);
    advance(8000);
    expect(result.current.index).toBe(1);
  });

  it('stops playback on manual navigation and wraps in both directions', () => {
    const { result } = renderHook(() => useCarousel(options));
    act(() => {
      result.current.next();
    });
    expect(result.current.index).toBe(1);
    expect(result.current.isPlaying).toBe(false);
    advance(16000);
    expect(result.current.index).toBe(1);
    act(() => {
      result.current.previous();
    });
    act(() => {
      result.current.previous();
    });
    expect(result.current.index).toBe(2);
    act(() => {
      result.current.goTo(0);
    });
    expect(result.current.index).toBe(0);
  });

  it('never starts playing under reduced motion', () => {
    const { result } = renderHook(() => useCarousel({ ...options, isReducedMotion: true }));
    expect(result.current.isPlaying).toBe(false);
    advance(40000);
    expect(result.current.index).toBe(0);
  });

  it('stops playing when reduced motion is turned on', () => {
    const { result, rerender } = renderHook((props: UseCarouselOptions) => useCarousel(props), {
      initialProps: options,
    });
    expect(result.current.isPlaying).toBe(true);
    rerender({ ...options, isReducedMotion: true });
    expect(result.current.isPlaying).toBe(false);
    advance(16000);
    expect(result.current.index).toBe(0);
  });

  it('does not play with a single slide', () => {
    const { result } = renderHook(() => useCarousel({ ...options, count: 1 }));
    advance(16000);
    expect(result.current.index).toBe(0);
  });
});

function Harness() {
  const carousel = useCarousel(options);
  return (
    <div data-testid="root" {...carousel.rootProps}>
      <output>{carousel.index}</output>
      <button type="button">Inside</button>
      <button type="button" onClick={carousel.togglePlay}>
        {carousel.isPlaying ? 'Pause' : 'Play'}
      </button>
    </div>
  );
}

describe('useCarousel root props', () => {
  it('pauses while focus is inside and resumes when focus leaves', () => {
    render(
      <>
        <Harness />
        <button type="button">Outside</button>
      </>,
    );
    act(() => {
      screen.getByRole('button', { name: 'Inside' }).focus();
    });
    advance(16000);
    expect(screen.getByRole('status')).toHaveTextContent('0');
    act(() => {
      screen.getByRole('button', { name: 'Outside' }).focus();
    });
    advance(8000);
    expect(screen.getByRole('status')).toHaveTextContent('1');
  });

  it('pauses while hovered and resumes on pointer leave', () => {
    render(<Harness />);
    const root = screen.getByTestId('root');
    fireEvent.pointerEnter(root);
    advance(16000);
    expect(screen.getByRole('status')).toHaveTextContent('0');
    fireEvent.pointerLeave(root);
    advance(8000);
    expect(screen.getByRole('status')).toHaveTextContent('1');
  });

  it('does not resume after leaving when the visitor paused', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }));
    act(() => {
      screen.getByRole('button', { name: 'Play' }).blur();
    });
    advance(16000);
    expect(screen.getByRole('status')).toHaveTextContent('0');
  });
});
