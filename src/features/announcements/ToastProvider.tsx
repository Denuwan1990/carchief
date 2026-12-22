import { createContext, use, useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { defineMessages, useIntl, type NoMessageValues } from 'react-intl';

type None = NoMessageValues;

import { ToastRegion, type ToastItem } from '@/ui';

import styles from './ToastProvider.module.css';

const messages = defineMessages<{
  region: None;
  dismiss: None;
}>({
  region: { id: 'toast.region', defaultMessage: 'Notifications' },
  dismiss: { id: 'toast.dismiss', defaultMessage: 'Dismiss notification' },
});

const MAX_TOASTS = 3;

/** Toasts that wait for the visitor: an error, or an action such as Undo. */
const waitsForVisitor = (toast: ToastItem) => toast.tone === 'error' || toast.action !== undefined;

/**
 * Keeps at most `MAX_TOASTS`. Passing messages leave first (oldest first), so
 * an Undo or an error is never pushed out by later confirmations.
 */
function trimQueue(queue: readonly QueuedToast[]): readonly QueuedToast[] {
  const result = [...queue];
  while (result.length > MAX_TOASTS) {
    const passing = result.findIndex((toast) => !waitsForVisitor(toast));
    result.splice(passing === -1 ? 0 : passing, 1);
  }
  return result;
}

export interface ToastInput extends Omit<ToastItem, 'id'> {
  /**
   * What the message is about, for example the comparison. A newer message
   * replaces an earlier passing one on the same topic, so quick repeated
   * actions do not pile up over the page.
   */
  readonly topic?: string | undefined;
}

type QueuedToast = ToastItem & Pick<ToastInput, 'topic'>;

export interface ToastState {
  /** Shows a short status message. Info and success dismiss themselves; errors and toasts with an action stay. */
  readonly notify: (toast: ToastInput) => string;
  readonly dismiss: (id: string) => void;
  /** Removes passing messages, for example before a dialog opens beneath them. An Undo or an error stays. */
  readonly dismissPassing: () => void;
}

const ToastContext = createContext<ToastState | null>(null);

/**
 * Owns the notification queue. The region is rendered once,
 * before any toast exists, so screen readers announce each new message. It
 * sits above anything registered at the bottom edge, such as the compare tray.
 */
export function ToastProvider({ children }: { readonly children: ReactNode }) {
  const intl = useIntl();
  const [toasts, setToasts] = useState<readonly QueuedToast[]>([]);
  const counter = useRef(0);

  const dismiss = useCallback((id: string) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback((toast: ToastInput) => {
    counter.current += 1;
    const id = `toast-${String(counter.current)}`;
    setToasts((current) =>
      trimQueue([
        ...current.filter(
          (existing) =>
            existing.message !== toast.message &&
            (toast.topic === undefined || existing.topic !== toast.topic || waitsForVisitor(existing)),
        ),
        { ...toast, id },
      ]),
    );
    return id;
  }, []);

  const dismissPassing = useCallback(() => {
    setToasts((current) => current.filter(waitsForVisitor));
  }, []);

  const value = useMemo(() => ({ notify, dismiss, dismissPassing }), [notify, dismiss, dismissPassing]);

  return (
    <ToastContext value={value}>
      {children}
      <ToastRegion
        className={styles.region}
        toasts={toasts}
        onDismiss={dismiss}
        dismissLabel={intl.formatMessage(messages.dismiss)}
        regionLabel={intl.formatMessage(messages.region)}
      />
    </ToastContext>
  );
}

export function useToast(): ToastState {
  const value = use(ToastContext);
  if (value === null) throw new Error('useToast must be used inside ToastProvider');
  return value;
}
