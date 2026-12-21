import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LiveRegion } from './LiveRegion';

/** Records every text value the region shows, so the clear-then-set sequence can be asserted. */
function recordText(element: HTMLElement): string[] {
  const seen: string[] = [element.textContent];
  const observer = new MutationObserver(() => seen.push(element.textContent));
  observer.observe(element, { childList: true, subtree: true, characterData: true });
  return seen;
}

describe('LiveRegion', () => {
  it('pre-renders an empty polite status region, then fills it', async () => {
    render(<LiveRegion message="24 vehicles found" />);
    const region = screen.getByRole('status');
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toHaveAttribute('aria-atomic', 'true');
    expect(region).toHaveTextContent('');
    await waitFor(() => {
      expect(region).toHaveTextContent('24 vehicles found');
    });
  });

  it('uses an assertive alert region when asked', async () => {
    render(<LiveRegion message="Your session will end in 1 minute" politeness="assertive" />);
    const region = screen.getByRole('alert');
    expect(region).toHaveAttribute('aria-live', 'assertive');
    await waitFor(() => {
      expect(region).toHaveTextContent('Your session will end in 1 minute');
    });
  });

  it('is visually hidden by default and visible on request', () => {
    const { rerender } = render(<LiveRegion message="" />);
    expect(screen.getByRole('status')).toHaveClass('cc-visually-hidden');
    rerender(<LiveRegion message="" isVisible />);
    expect(screen.getByRole('status')).not.toHaveClass('cc-visually-hidden');
  });

  it('announces a new message', async () => {
    const { rerender } = render(<LiveRegion message="24 vehicles found" />);
    const region = screen.getByRole('status');
    await waitFor(() => {
      expect(region).toHaveTextContent('24 vehicles found');
    });
    rerender(<LiveRegion message="3 vehicles found" />);
    await waitFor(() => {
      expect(region).toHaveTextContent('3 vehicles found');
    });
  });

  it('re-announces an identical message by clearing the region first', async () => {
    const { rerender } = render(<LiveRegion message="Added to shortlist" announcementId={1} />);
    const region = screen.getByRole('status');
    await waitFor(() => {
      expect(region).toHaveTextContent('Added to shortlist');
    });
    const seen = recordText(region);
    rerender(<LiveRegion message="Added to shortlist" announcementId={2} />);
    // The initial value is seen[0]; after the rerender the region must be emptied, then filled again.
    await waitFor(() => {
      expect(seen.slice(1)).toEqual(['', 'Added to shortlist']);
    });
  });
});
