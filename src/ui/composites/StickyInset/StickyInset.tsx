import { createContext, useContext, useEffect, useState, type ReactNode, type RefObject } from 'react';

/** The viewport edge a fixed or sticky surface covers. */
export type StickyInsetEdge = 'block-start' | 'block-end';

/**
 * `surface`: part of the layout (a sticky header, the compare tray); it sets the
 * published inset that other fixed elements and the page room are placed by.
 * `overlay`: transient content over the page (toasts); focus is kept clear of
 * it, but it takes no room and does not move other surfaces. Its own extent is
 * published apart, for a dialog that has to stay clear of it.
 */
export type StickyInsetKind = 'surface' | 'overlay';

export interface StickyInsetProviderProps {
  readonly children: ReactNode;
  /** Extra space in px kept between a focused element and a surface. Defaults to 8. */
  readonly gap?: number | undefined;
}

interface StickyInsetRegistry {
  readonly register: (element: HTMLElement, edge: StickyInsetEdge, kind: StickyInsetKind) => () => void;
}

const EDGES: readonly StickyInsetEdge[] = ['block-start', 'block-end'];

const insetVariable = (edge: StickyInsetEdge) => `--cc-sticky-inset-${edge}`;
/** How far an overlay reaches in from the bottom edge. Set only while one is shown. */
const OVERLAY_INSET = '--cc-overlay-inset-block-end';
const scrollPaddingProperty = (edge: StickyInsetEdge) => `scroll-padding-${edge}`;
/**
 * A fixed bottom surface covers the end of the page, so the page gets the same
 * room below its content; without it the last content could never scroll clear.
 * Top surfaces are sticky and take their own room in the flow.
 */
const PAGE_ROOM = 'padding-block-end';

const StickyInsetContext = createContext<StickyInsetRegistry | null>(null);

function clamp(value: number, max: number): number {
  return Math.min(Math.max(value, 0), max);
}

/**
 * Keeps the registered surfaces, measures how far each one reaches into the
 * viewport, publishes the result on the root element and keeps focused
 * elements clear of them.
 */
function createStickyInsetController() {
  const elements = new Map<HTMLElement, { edge: StickyInsetEdge; kind: StickyInsetKind }>();
  /** How far the layout surfaces reach in: published for positioning and page room. */
  const insets: Record<StickyInsetEdge, number> = { 'block-start': 0, 'block-end': 0 };
  /** How far anything registered reaches in, overlays included: what focus must stay clear of. */
  const covers: Record<StickyInsetEdge, number> = { 'block-start': 0, 'block-end': 0 };
  let gap = 8;
  let resizeObserver: ResizeObserver | null = null;
  let isConnected = false;

  /** Measures the surfaces; returns true when an overlay or surface now reaches further in than before. */
  const measure = (): boolean => {
    const viewport = window.innerHeight;
    const next: Record<StickyInsetEdge, number> = { 'block-start': 0, 'block-end': 0 };
    const nextOverlay: Record<StickyInsetEdge, number> = { 'block-start': 0, 'block-end': 0 };
    const reach = (kind: StickyInsetKind, into: Record<StickyInsetEdge, number>) => {
      for (const [element, entry] of elements) {
        if (entry.kind !== kind) continue;
        const rect = element.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        const extent = Math.round(
          entry.edge === 'block-start' ? clamp(rect.bottom, viewport) : clamp(viewport - rect.top, viewport),
        );
        into[entry.edge] = Math.max(into[entry.edge], extent);
      }
    };
    if (!isConnected) return false;
    let grew = false;
    const style = document.documentElement.style;
    reach('surface', next);
    for (const edge of EDGES) {
      insets[edge] = next[edge];
      if (next[edge] > 0) {
        style.setProperty(insetVariable(edge), `${next[edge]}px`);
        if (edge === 'block-end') style.setProperty(PAGE_ROOM, `var(${insetVariable(edge)})`);
      } else {
        style.removeProperty(insetVariable(edge));
        if (edge === 'block-end') style.removeProperty(PAGE_ROOM);
      }
    }
    // After the surfaces are published: an overlay is placed by their inset.
    reach('overlay', nextOverlay);
    if (nextOverlay['block-end'] > 0) style.setProperty(OVERLAY_INSET, `${nextOverlay['block-end']}px`);
    else style.removeProperty(OVERLAY_INSET);
    for (const edge of EDGES) {
      const nextCover = Math.max(next[edge], nextOverlay[edge]);
      if (nextCover > covers[edge]) grew = true;
      covers[edge] = nextCover;
      if (nextCover > 0) {
        style.setProperty(
          scrollPaddingProperty(edge),
          nextCover === next[edge] ? `calc(var(${insetVariable(edge)}) + ${gap}px)` : `${nextCover + gap}px`,
        );
      } else {
        style.removeProperty(scrollPaddingProperty(edge));
      }
    }
    return grew;
  };

  const isInsideSurface = (target: Element) => {
    for (const element of elements.keys()) {
      if (element.contains(target)) return true;
    }
    return false;
  };

  /** Scrolls a focused element out from under the surfaces if the browser's own scroll left it covered. */
  const revealFocused = (target: Element) => {
    measure();
    const start = covers['block-start'];
    const end = covers['block-end'];
    if (start === 0 && end === 0) return;
    const rect = target.getBoundingClientRect();
    const visibleTop = start > 0 ? start + gap : 0;
    const visibleBottom = end > 0 ? window.innerHeight - end - gap : window.innerHeight;
    let delta = 0;
    if (rect.bottom > visibleBottom) delta = rect.bottom - visibleBottom;
    // Never push the start of a tall element above the visible area.
    if (rect.top - delta < visibleTop) delta = rect.top - visibleTop;
    if (delta !== 0) window.scrollBy({ top: delta, behavior: 'instant' });
  };

  const onFocusIn = (event: FocusEvent) => {
    const target = event.target;
    if (!(target instanceof Element) || target === document.body || target === document.documentElement)
      return;
    if (isInsideSurface(target)) return;
    // Let the browser finish its own scroll (which honours scroll-padding) first.
    // Fast Tab presses queue several frames; only the element that still has focus is revealed.
    window.requestAnimationFrame(() => {
      if (target.isConnected && target === document.activeElement) revealFocused(target);
    });
  };

  let frame = 0;
  const onViewportChange = () => {
    if (frame !== 0) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      // A toast may have arrived since the last measure; whichever measure sees it reveals focus.
      measureAndReveal();
    });
  };

  /** Something new now covers more of the viewport: keep the element that already has focus visible. */
  const revealActiveIfCovered = () => {
    const target = document.activeElement;
    if (
      target === null ||
      target === document.body ||
      target === document.documentElement ||
      isInsideSurface(target)
    )
      return;
    revealFocused(target);
  };

  const measureAndReveal = () => {
    if (measure()) revealActiveIfCovered();
  };

  return {
    register: (element: HTMLElement, edge: StickyInsetEdge, kind: StickyInsetKind) => {
      elements.set(element, { edge, kind });
      resizeObserver?.observe(element);
      measureAndReveal();
      return () => {
        elements.delete(element);
        resizeObserver?.unobserve(element);
        measure();
      };
    },
    setGap: (next: number) => {
      gap = next;
      measure();
    },
    connect: () => {
      isConnected = true;
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
          measureAndReveal();
        });
        for (const element of elements.keys()) resizeObserver.observe(element);
      }
      window.addEventListener('resize', onViewportChange);
      window.addEventListener('scroll', onViewportChange, { passive: true });
      document.addEventListener('focusin', onFocusIn);
      measure();
      return () => {
        isConnected = false;
        resizeObserver?.disconnect();
        resizeObserver = null;
        window.removeEventListener('resize', onViewportChange);
        window.removeEventListener('scroll', onViewportChange);
        document.removeEventListener('focusin', onFocusIn);
        if (frame !== 0) window.cancelAnimationFrame(frame);
        frame = 0;
        const style = document.documentElement.style;
        for (const edge of EDGES) {
          insets[edge] = 0;
          covers[edge] = 0;
          style.removeProperty(insetVariable(edge));
          style.removeProperty(scrollPaddingProperty(edge));
        }
        style.removeProperty(PAGE_ROOM);
        style.removeProperty(OVERLAY_INSET);
      };
    },
  };
}

/**
 * Registry for fixed and sticky surfaces (a sticky header, the compare tray,
 * toasts) so keyboard focus is never hidden behind them (WCAG 2.4.11 Focus
 * Not Obscured). It publishes `--cc-sticky-inset-block-start` and
 * `--cc-sticky-inset-block-end` on the root element, sets matching
 * `scroll-padding`, and scrolls a newly focused element clear of the
 * surfaces when the browser's own scrolling left it covered.
 */
export function StickyInsetProvider({ children, gap = 8 }: StickyInsetProviderProps) {
  const [controller] = useState(createStickyInsetController);
  const [registry] = useState<StickyInsetRegistry>(() => ({ register: controller.register }));

  useEffect(() => controller.connect(), [controller]);

  useEffect(() => {
    controller.setGap(gap);
  }, [controller, gap]);

  return <StickyInsetContext value={registry}>{children}</StickyInsetContext>;
}

/**
 * Registers a fixed or sticky surface with the nearest `StickyInsetProvider`
 * while mounted and `isActive`. Pass `kind="overlay"` for transient content
 * such as toasts. Does nothing outside a provider.
 */
export function useStickyInset(
  ref: RefObject<HTMLElement | null>,
  edge: StickyInsetEdge,
  isActive = true,
  kind: StickyInsetKind = 'surface',
): void {
  const registry = useContext(StickyInsetContext);
  useEffect(() => {
    const element = ref.current;
    if (registry === null || !isActive || element === null) return undefined;
    return registry.register(element, edge, kind);
  }, [registry, ref, edge, isActive, kind]);
}
