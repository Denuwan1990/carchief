import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { CarouselControls, type CarouselControlsProps } from './CarouselControls';

const labels: CarouselControlsProps['labels'] = {
  play: 'Play slideshow',
  pause: 'Pause slideshow',
  previous: 'Previous slide',
  next: 'Next slide',
  slide: (n, total) => `Slide ${n} of ${total}`,
};

function renderControls(overrides: Partial<CarouselControlsProps> = {}) {
  const handlers = {
    onTogglePlay: vi.fn(),
    onPrevious: vi.fn(),
    onNext: vi.fn(),
    onGoTo: vi.fn(),
  };
  render(<CarouselControls index={1} count={3} isPlaying labels={labels} {...handlers} {...overrides} />);
  return handlers;
}

describe('CarouselControls', () => {
  it('names the play button by its current action', () => {
    renderControls();
    expect(screen.getByRole('button', { name: 'Pause slideshow' })).toBeInTheDocument();
  });

  it('shows Play when paused', () => {
    renderControls({ isPlaying: false });
    expect(screen.getByRole('button', { name: 'Play slideshow' })).toBeInTheDocument();
  });

  it('calls the handlers for play, previous, next and slide pickers', async () => {
    const user = userEvent.setup();
    const handlers = renderControls();
    await user.click(screen.getByRole('button', { name: 'Pause slideshow' }));
    expect(handlers.onTogglePlay).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Previous slide' }));
    expect(handlers.onPrevious).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Next slide' }));
    expect(handlers.onNext).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Slide 3 of 3' }));
    expect(handlers.onGoTo).toHaveBeenCalledWith(2);
  });

  it('marks the current slide picker with aria-current', () => {
    renderControls();
    expect(screen.getByRole('button', { name: 'Slide 2 of 3' })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: 'Slide 1 of 3' })).not.toHaveAttribute('aria-current');
  });

  it('hides slide pickers when onGoTo is omitted', () => {
    renderControls({ onGoTo: undefined });
    expect(screen.queryByRole('button', { name: /^Slide/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(3);
  });

  it('keeps the accessible name equal to the visible play text', () => {
    renderControls({ showPlayText: true });
    const button = screen.getByRole('button', { name: 'Pause slideshow' });
    expect(button).toHaveTextContent('Pause slideshow');
  });
});
