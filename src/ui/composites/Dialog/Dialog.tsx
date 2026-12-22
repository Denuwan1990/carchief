import { X } from 'lucide-react';
import { useEffect, useId, useState, type ReactElement, type ReactNode } from 'react';
import { Dialog as AriaDialog, DialogTrigger, Heading, Modal, ModalOverlay } from 'react-aria-components';

import { cx } from '@/ui/internal/cx';
import { IconButton } from '@/ui/primitives/IconButton';
import styles from './Dialog.module.css';

export type DialogSize = 'sm' | 'md' | 'lg';
export type DialogVariant = 'modal' | 'drawer';

/** Content that may need the close function, for example a "Cancel" button. */
export type DialogContent = ReactNode | ((close: () => void) => ReactNode);

export interface DialogProps {
  /** Visible heading that names the dialog, for example "Request a shipping estimate". */
  readonly title: string;
  /** Accessible name of the close button, for example "Close". */
  readonly closeLabel: string;
  readonly children: DialogContent;
  /** Actions pinned below the scrolling body, normally CarChief `Button`s. */
  readonly footer?: DialogContent;
  /** Short text under the title; it becomes the dialog's accessible description. */
  readonly description?: ReactNode;
  /** Width from 48em: `sm` 25rem, `md` 35rem (default), `lg` 50rem. Phones are always full screen. */
  readonly size?: DialogSize | undefined;
  /**
   * `modal` (default) is centred from 48em. `drawer` slides in from the
   * inline end (the right in left-to-right languages, the left in Arabic) as a
   * side panel from 48em. Both are full screen on phones.
   */
  readonly variant?: DialogVariant | undefined;
  /** Controlled open state. */
  readonly isOpen?: boolean | undefined;
  /** Initial open state when uncontrolled. */
  readonly defaultOpen?: boolean | undefined;
  readonly onOpenChange?: ((isOpen: boolean) => void) | undefined;
  /**
   * The element that opens the dialog, normally a CarChief `Button`. When
   * given, focus returns to it when the dialog closes.
   */
  readonly trigger?: ReactElement | undefined;
  /** Whether Escape and a click on the backdrop close the dialog. Defaults to true. */
  readonly isDismissable?: boolean | undefined;
}

function renderContent(content: DialogContent, close: () => void): ReactNode {
  return typeof content === 'function' ? content(close) : content;
}

/**
 * Tracks whether an element's content overflows, so a scrolling body can be
 * made focusable for keyboard scrolling only when it actually scrolls.
 */
function useIsScrollable(element: HTMLElement | null): boolean {
  const [isScrollable, setIsScrollable] = useState(false);
  useEffect(() => {
    if (element === null || typeof ResizeObserver === 'undefined') return undefined;
    const measure = () => {
      setIsScrollable(element.scrollHeight > element.clientHeight + 1);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const child of Array.from(element.children)) observer.observe(child);
    measure();
    return () => {
      observer.disconnect();
    };
  }, [element]);
  return isScrollable;
}

/**
 * Modal dialog or side drawer built on React Aria. Focus moves into the
 * dialog when it opens, Tab and Shift+Tab stay inside, the rest of the page is
 * hidden from assistive technology, and focus returns to the trigger on close.
 */
export function Dialog({
  title,
  closeLabel,
  children,
  footer,
  description,
  size = 'md',
  variant = 'modal',
  isOpen,
  defaultOpen,
  onOpenChange,
  trigger,
  isDismissable = true,
}: DialogProps) {
  const descriptionId = useId();
  const [bodyElement, setBodyElement] = useState<HTMLDivElement | null>(null);
  const isScrollable = useIsScrollable(bodyElement);
  const hasDescription = description !== undefined && description !== null;
  const hasFooter = footer !== undefined && footer !== null;

  const stateProps = {
    ...(isOpen === undefined ? {} : { isOpen }),
    ...(defaultOpen === undefined ? {} : { defaultOpen }),
    ...(onOpenChange === undefined ? {} : { onOpenChange }),
  };

  const overlay = (
    <ModalOverlay
      className={cx(styles.overlay)}
      data-variant={variant}
      isDismissable={isDismissable}
      isKeyboardDismissDisabled={!isDismissable}
      {...(trigger === undefined ? stateProps : {})}
    >
      <Modal className={cx(styles.modal)} data-variant={variant} data-size={size}>
        <AriaDialog
          className={cx(styles.dialog)}
          {...(hasDescription ? { 'aria-describedby': descriptionId } : {})}
        >
          {({ close }) => (
            <>
              <div className={styles.header}>
                <div className={styles.heading}>
                  <Heading slot="title" level={2} className={cx(styles.title)}>
                    {/* Isolated, so a Latin name that starts with a year keeps its order in right-to-left. */}
                    <bdi>{title}</bdi>
                  </Heading>
                  {hasDescription && (
                    <p id={descriptionId} className={styles.description}>
                      {description}
                    </p>
                  )}
                </div>
                <IconButton icon={X} label={closeLabel} onPress={close} />
              </div>
              <div
                ref={setBodyElement}
                className={styles.body}
                {...(isScrollable ? { tabIndex: 0, role: 'region', 'aria-label': title } : {})}
              >
                {renderContent(children, close)}
              </div>
              {hasFooter && <div className={styles.footer}>{renderContent(footer, close)}</div>}
            </>
          )}
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );

  if (trigger === undefined) return overlay;

  return (
    <DialogTrigger {...stateProps}>
      {trigger}
      {overlay}
    </DialogTrigger>
  );
}
