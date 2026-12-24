import { act, render, screen, waitFor } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { StickyInsetProvider, useStickyInset } from './StickyInset';

const VIEWPORT_HEIGHT = 800;

function rect(top: number, height: number): DOMRect {
  return {
    x: 0,
    y: top,
    top,
    bottom: top + height,
    left: 0,
    right: 400,
    width: 400,
    height,
    toJSON: () => ({}),
  };
}

function Tray({ isActive = true }: { readonly isActive?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useStickyInset(ref, 'block-end', isActive);
  return (
    <div ref={ref} data-testid="tray">
      <button type="button">Compare</button>
    </div>
  );
}

/** Transient notifications above the tray: they cover content but take no room in the layout. */
function Toasts({ isActive = true }: { readonly isActive?: boolean }) {
  const ref = useRef<HTMLOListElement>(null);
  useStickyInset(ref, 'block-end', isActive, 'overlay');
  return <ol ref={ref} data-testid="toasts" />;
}

function Header() {
  const ref = useRef<HTMLDivElement>(null);
  useStickyInset(ref, 'block-start');
  return <div ref={ref} data-testid="header" />;
}

const rootStyle = () => document.documentElement.style;

let scrollBy: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.stubGlobal('innerHeight', VIEWPORT_HEIGHT);
  scrollBy = vi.fn();
  vi.stubGlobal('scrollBy', scrollBy);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    if (this.dataset.testid === 'tray') return rect(VIEWPORT_HEIGHT - 120, 120);
    if (this.dataset.testid === 'header') return rect(0, 64);
    if (this.dataset.testid === 'toasts') return rect(VIEWPORT_HEIGHT - 300, 180);
    if (this.dataset.testid === 'mid') return rect(560, 44);
    if (this.dataset.testid === 'low') return rect(VIEWPORT_HEIGHT - 60, 44);
    if (this.dataset.testid === 'high') return rect(20, 44);
    return rect(200, 44);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('StickyInsetProvider', () => {
  it('publishes the registered surface extent as a CSS variable and scroll padding', () => {
    const { unmount } = render(
      <StickyInsetProvider>
        <Tray />
        <Header />
      </StickyInsetProvider>,
    );
    expect(rootStyle().getPropertyValue('--cc-sticky-inset-block-end')).toBe('120px');
    expect(rootStyle().getPropertyValue('--cc-sticky-inset-block-start')).toBe('64px');
    unmount();
    expect(rootStyle().getPropertyValue('--cc-sticky-inset-block-end')).toBe('');
    expect(rootStyle().getPropertyValue('--cc-sticky-inset-block-start')).toBe('');
  });

  it('adds room under the page for a bottom surface so the last content can scroll above it', () => {
    const view = render(
      <StickyInsetProvider>
        <Tray />
      </StickyInsetProvider>,
    );
    expect(rootStyle().getPropertyValue('padding-block-end')).toBe('var(--cc-sticky-inset-block-end)');
    view.unmount();
    expect(rootStyle().getPropertyValue('padding-block-end')).toBe('');
  });

  it('removes the inset when the surface unregisters', () => {
    const { rerender } = render(
      <StickyInsetProvider>
        <Tray />
      </StickyInsetProvider>,
    );
    expect(rootStyle().getPropertyValue('--cc-sticky-inset-block-end')).toBe('120px');
    rerender(
      <StickyInsetProvider>
        <Tray isActive={false} />
      </StickyInsetProvider>,
    );
    expect(rootStyle().getPropertyValue('--cc-sticky-inset-block-end')).toBe('');
  });

  it('scrolls a focused element out from under a bottom surface by the obscured amount', async () => {
    render(
      <StickyInsetProvider gap={8}>
        <a href="#low" data-testid="low">
          Low link
        </a>
        <Tray />
      </StickyInsetProvider>,
    );
    act(() => {
      screen.getByRole('link', { name: 'Low link' }).focus();
    });
    // Visible area ends at 800 - 120 - 8 = 672; the link ends at 784.
    await waitFor(() => {
      expect(scrollBy).toHaveBeenCalledWith({ top: 112, behavior: 'instant' });
    });
  });

  it('scrolls a focused element out from under a top surface', async () => {
    render(
      <StickyInsetProvider gap={8}>
        <Header />
        <a href="#high" data-testid="high">
          High link
        </a>
      </StickyInsetProvider>,
    );
    act(() => {
      screen.getByRole('link', { name: 'High link' }).focus();
    });
    // Visible area starts at 64 + 8 = 72; the link starts at 20.
    await waitFor(() => {
      expect(scrollBy).toHaveBeenCalledWith({ top: -52, behavior: 'instant' });
    });
  });

  it('does not scroll for focus inside the registered surface or for unobscured elements', async () => {
    render(
      <StickyInsetProvider>
        <a href="#middle">Middle link</a>
        <Tray />
      </StickyInsetProvider>,
    );
    act(() => {
      screen.getByRole('button', { name: 'Compare' }).focus();
    });
    act(() => {
      screen.getByRole('link', { name: 'Middle link' }).focus();
    });
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
    await new Promise((resolve) => {
      requestAnimationFrame(resolve);
    });
    expect(scrollBy).not.toHaveBeenCalled();
  });

  it('does nothing outside a provider', () => {
    render(<Tray />);
    expect(rootStyle().getPropertyValue('--cc-sticky-inset-block-end')).toBe('');
  });

  it('only scrolls for the element that still has focus when focus moves quickly', async () => {
    render(
      <StickyInsetProvider gap={8}>
        <a href="#low" data-testid="low">
          Low link
        </a>
        <a href="#high" data-testid="high">
          High link
        </a>
        <Tray />
      </StickyInsetProvider>,
    );
    act(() => {
      // Several Tab presses within one frame: only the last stop matters.
      screen.getByRole('link', { name: 'Low link' }).focus();
      screen.getByRole('link', { name: 'High link' }).focus();
    });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(scrollBy).not.toHaveBeenCalled();
  });

  describe('overlays such as toasts', () => {
    it('keep the published inset and page room to the layout surfaces', () => {
      render(
        <StickyInsetProvider>
          <Tray />
          <Toasts />
        </StickyInsetProvider>,
      );
      expect(rootStyle().getPropertyValue('--cc-sticky-inset-block-end')).toBe('120px');
      expect(rootStyle().getPropertyValue('padding-block-end')).toBe('var(--cc-sticky-inset-block-end)');
      // The browser's own focus scrolling keeps clear of the overlay too.
      expect(rootStyle().getPropertyValue('scroll-padding-block-end')).toBe('308px');
    });

    it('publish their own extent, so a dialog can keep its content clear of them', () => {
      const view = render(
        <StickyInsetProvider>
          <Tray />
        </StickyInsetProvider>,
      );
      expect(rootStyle().getPropertyValue('--cc-overlay-inset-block-end')).toBe('');
      view.rerender(
        <StickyInsetProvider>
          <Tray />
          <Toasts />
        </StickyInsetProvider>,
      );
      expect(rootStyle().getPropertyValue('--cc-overlay-inset-block-end')).toBe('300px');
      view.unmount();
      expect(rootStyle().getPropertyValue('--cc-overlay-inset-block-end')).toBe('');
    });

    it('scroll a newly focused element out from under the overlay', async () => {
      render(
        <StickyInsetProvider gap={8}>
          <a href="#mid" data-testid="mid">
            Middle link
          </a>
          <Tray />
          <Toasts />
        </StickyInsetProvider>,
      );
      act(() => {
        screen.getByRole('link', { name: 'Middle link' }).focus();
      });
      // Visible area ends at 800 - 300 - 8 = 492; the link ends at 604.
      await waitFor(() => {
        expect(scrollBy).toHaveBeenCalledWith({ top: 112, behavior: 'instant' });
      });
    });

    it('scroll the focused element clear when an overlay appears over it', async () => {
      const view = render(
        <StickyInsetProvider gap={8}>
          <a href="#mid" data-testid="mid">
            Middle link
          </a>
          <Tray />
          <Toasts isActive={false} />
        </StickyInsetProvider>,
      );
      act(() => {
        screen.getByRole('link', { name: 'Middle link' }).focus();
      });
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(scrollBy).not.toHaveBeenCalled();
      view.rerender(
        <StickyInsetProvider gap={8}>
          <a href="#mid" data-testid="mid">
            Middle link
          </a>
          <Tray />
          <Toasts />
        </StickyInsetProvider>,
      );
      await waitFor(() => {
        expect(scrollBy).toHaveBeenCalledWith({ top: 112, behavior: 'instant' });
      });
    });
  });
});
