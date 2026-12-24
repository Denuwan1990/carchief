import { CircleCheck, CircleExclamationPoint, Info, X, type LucideIcon } from 'lucide-react';
import { useEffect, useEffectEvent, useRef, useState, type RefObject } from 'react';

import { cx } from '@/ui/internal/cx';
import { useStickyInset } from '@/ui/composites/StickyInset';
import { Button } from '@/ui/primitives/Button';
import { Icon } from '@/ui/primitives/Icon';
import { IconButton } from '@/ui/primitives/IconButton';
import styles from './Toast.module.css';

export type ToastTone = 'info' | 'success' | 'error';

export interface ToastAction {
  /** Short verb, for example "Undo" or "View shortlist". */
  readonly label: string;
  /** Fuller name for assistive technology. Starts with the visible label, for example "Undo, restore the comparison". */
  readonly accessibleName?: string | undefined;
  readonly onPress: () => void;
  /** Dismiss the toast after the action runs (for one-shot actions such as Undo). */
  readonly dismissOnPress?: boolean | undefined;
  /**
   * Move focus to the action when the toast appears. Only for an action that
   * replaces a control which just disappeared (for example Undo after
   * "Clear all" removed the tray that held focus).
   */
  readonly autoFocus?: boolean | undefined;
}

export interface ToastItem {
  /** Stable id, used as the React key and passed back to `onDismiss`. */
  readonly id: string;
  readonly tone: ToastTone;
  /** One short sentence, for example "2024 Suzuki Swift Hybrid saved to your shortlist". */
  readonly message: string;
  /** Optional action. A toast with an action never dismisses itself. */
  readonly action?: ToastAction | undefined;
}

export interface ToastProps {
  readonly toast: ToastItem;
  /** Called with the toast id when it is dismissed by the button or by its timer. */
  readonly onDismiss: (id: string) => void;
  /** Accessible name of the dismiss button, for example "Dismiss notification". */
  readonly dismissLabel: string;
  /** Delay before info and success toasts dismiss themselves. Defaults to 6000 ms. */
  readonly autoDismissMs?: number | undefined;
}

export interface ToastRegionProps {
  /** The visible toasts, oldest first. The application owns the queue. */
  readonly toasts: readonly ToastItem[];
  /** Remove the toast with this id from the application's queue. */
  readonly onDismiss: (id: string) => void;
  /** Accessible name of each dismiss button, for example "Dismiss notification". */
  readonly dismissLabel: string;
  /** Accessible name of the region, for example "Notifications". */
  readonly regionLabel: string;
  /** Delay before info and success toasts dismiss themselves. Defaults to 6000 ms. */
  readonly autoDismissMs?: number | undefined;
  /** Lift the region above a bottom tray (for example the compare tray). */
  readonly isRaised?: boolean | undefined;
  readonly className?: string | undefined;
}

const DEFAULT_AUTO_DISMISS_MS = 6000;

/**
 * Observes whether an element is hovered or contains focus. These are passive
 * observers (they only pause a timer), so they are attached as native
 * listeners rather than as interactive handlers on a non-interactive element.
 */
function useHoverOrFocusWithin(ref: RefObject<HTMLElement | null>): boolean {
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (element === null) return undefined;
    const onEnter = () => {
      setIsHovered(true);
    };
    const onLeave = () => {
      setIsHovered(false);
    };
    const onFocusIn = () => {
      setHasFocus(true);
    };
    const onFocusOut = (event: FocusEvent) => {
      if (!(event.relatedTarget instanceof Node && element.contains(event.relatedTarget))) setHasFocus(false);
    };
    element.addEventListener('pointerenter', onEnter);
    element.addEventListener('pointerleave', onLeave);
    element.addEventListener('focusin', onFocusIn);
    element.addEventListener('focusout', onFocusOut);
    return () => {
      element.removeEventListener('pointerenter', onEnter);
      element.removeEventListener('pointerleave', onLeave);
      element.removeEventListener('focusin', onFocusIn);
      element.removeEventListener('focusout', onFocusOut);
    };
  }, [ref]);
  return isHovered || hasFocus;
}

const TONE_ICONS: Readonly<Record<ToastTone, LucideIcon>> = {
  info: Info,
  success: CircleCheck,
  error: CircleExclamationPoint,
};

/**
 * One notification. Info and success toasts without an action dismiss
 * themselves; the timer pauses while the toast is hovered or contains focus
 * and resumes with the time that was left (WCAG 2.2.1).
 */
export function Toast({
  toast,
  onDismiss,
  dismissLabel,
  autoDismissMs = DEFAULT_AUTO_DISMISS_MS,
}: ToastProps) {
  const { id, tone, message, action } = toast;
  const canAutoDismiss = tone !== 'error' && action === undefined;
  const itemRef = useRef<HTMLLIElement>(null);
  const isPaused = useHoverOrFocusWithin(itemRef);
  const remainingMs = useRef(autoDismissMs);
  const dismissByTimer = useEffectEvent(() => {
    onDismiss(id);
  });
  const focusAction = action?.autoFocus === true;

  useEffect(() => {
    if (focusAction) itemRef.current?.querySelector<HTMLElement>('button')?.focus();
  }, [focusAction]);

  useEffect(() => {
    if (!canAutoDismiss || isPaused) return undefined;
    const startedAt = Date.now();
    const timer = setTimeout(() => {
      dismissByTimer();
    }, remainingMs.current);
    return () => {
      clearTimeout(timer);
      remainingMs.current = Math.max(0, remainingMs.current - (Date.now() - startedAt));
    };
  }, [canAutoDismiss, isPaused]);

  return (
    <li ref={itemRef} className={styles.toast} data-tone={tone} data-toast-id={id} data-surface="dark">
      <Icon icon={TONE_ICONS[tone]} size={20} className={styles.icon} />
      <p className={styles.message}>{message}</p>
      {action !== undefined && (
        <Button
          variant="text"
          size="sm"
          accessibleName={action.accessibleName}
          onPress={() => {
            action.onPress();
            if (action.dismissOnPress === true) onDismiss(id);
          }}
        >
          {action.label}
        </Button>
      )}
      <IconButton
        icon={X}
        label={dismissLabel}
        size="sm"
        onPress={() => {
          onDismiss(id);
        }}
      />
    </li>
  );
}

/**
 * Fixed notification area at the bottom inline-end corner. The region and its
 * polite live list are always rendered, so new toasts are announced. When a
 * focused toast is dismissed, focus moves to the neighbouring toast or back to
 * where it was before entering the region.
 *
 * It stays above an open dialog and keeps working there: without the top layer
 * mark, React Aria makes the region inert while it is still drawn, and a press
 * on Undo would reach whatever the dialog shows under it.
 * This is for mouse and touch: Tab stays in the dialog, so a keyboard user closes it first.
 */
export function ToastRegion({
  toasts,
  onDismiss,
  dismissLabel,
  regionLabel,
  autoDismissMs = DEFAULT_AUTO_DISMISS_MS,
  isRaised = false,
  className,
}: ToastRegionProps) {
  const regionRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLOListElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  // Toasts cover the page without taking room in it: keep keyboard focus clear of them.
  useStickyInset(listRef, 'block-end', toasts.length > 0, 'overlay');

  // Remember where focus came from when it enters the region (a passive observer, as above).
  useEffect(() => {
    const region = regionRef.current;
    if (region === null) return undefined;
    const rememberOrigin = (event: FocusEvent) => {
      const from = event.relatedTarget;
      if (from instanceof HTMLElement && !region.contains(from)) returnFocusRef.current = from;
    };
    region.addEventListener('focusin', rememberOrigin);
    return () => {
      region.removeEventListener('focusin', rememberOrigin);
    };
  }, []);

  const dismiss = (id: string) => {
    const list = listRef.current;
    if (list?.contains(document.activeElement)) {
      const items = Array.from(list.querySelectorAll<HTMLElement>('[data-toast-id]'));
      const index = items.findIndex((item) => item.dataset.toastId === id);
      const neighbour = items[index + 1] ?? items[index - 1];
      const neighbourButtons = neighbour?.querySelectorAll<HTMLElement>('button');
      const target = neighbourButtons?.[neighbourButtons.length - 1];
      if (target !== undefined) target.focus();
      else if (returnFocusRef.current?.isConnected) returnFocusRef.current.focus();
    }
    onDismiss(id);
  };

  return (
    <section
      ref={regionRef}
      aria-label={regionLabel}
      className={cx(styles.region, className)}
      data-raised={isRaised || undefined}
      data-react-aria-top-layer
    >
      <ol ref={listRef} className={styles.list} aria-live="polite">
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            toast={toast}
            onDismiss={dismiss}
            dismissLabel={dismissLabel}
            autoDismissMs={autoDismissMs}
          />
        ))}
      </ol>
    </section>
  );
}
