import { ChevronDown, type LucideIcon } from 'lucide-react';
import { useEffect, useEffectEvent, useId, useRef, useState, type ReactNode } from 'react';

import { cx } from '@/ui/internal/cx';
import { Icon } from '@/ui/primitives/Icon';
import styles from './PopoverDisclosure.module.css';

/** Panel content that may need the close function, for example an "Apply" button. */
export type PopoverDisclosureContent = ReactNode | ((close: () => void) => ReactNode);

export interface PopoverDisclosureProps {
  /** Visible trigger content, for example "Vehicles" or the current language. */
  readonly label: ReactNode;
  /**
   * Overrides the trigger's accessible name. Use only when it must differ from
   * the visible label, and start it with the visible text (WCAG 2.5.3).
   */
  readonly accessibleName?: string | undefined;
  /** Decorative icon before the label. */
  readonly icon?: LucideIcon | undefined;
  /** Show a chevron that turns when open. Defaults to true. */
  readonly showChevron?: boolean | undefined;
  /**
   * Visually hide the text label below a breakpoint (`md` 48em, `xl` 80em). The
   * label stays the accessible name; pair it with `icon` so the trigger is not empty.
   */
  readonly hideLabelBelow?: 'md' | 'xl' | undefined;
  readonly children: PopoverDisclosureContent;
  /** Align the panel with the trigger's inline start (default) or inline end. */
  readonly align?: 'start' | 'end' | undefined;
  /** Names the panel as a region, for settings panels that are not a list of links. */
  readonly panelLabel?: string | undefined;
  /** Trigger colours for light (default) or dark surfaces. */
  readonly tone?: 'light' | 'dark' | undefined;
  /** Trigger fills its container and its label may wrap (a full-width bar on small screens, long translations). */
  readonly fullWidth?: boolean | undefined;
  readonly className?: string | undefined;
  /** Controlled open state. */
  readonly isOpen?: boolean | undefined;
  readonly onOpenChange?: ((isOpen: boolean) => void) | undefined;
}

/**
 * Non-modal disclosure: a button that shows and hides a panel below it, for
 * navigation menus and small settings panels. It is not an ARIA menu; the
 * panel holds ordinary links and controls in the normal tab order.
 *
 * The panel closes on Escape (focus returns to the trigger), on a pointer
 * press outside, when focus moves outside, when a link inside is clicked, and
 * when the browser goes Back or Forward.
 * Opening does not move focus.
 */
export function PopoverDisclosure({
  label,
  accessibleName,
  icon,
  showChevron = true,
  hideLabelBelow,
  children,
  align = 'start',
  panelLabel,
  tone = 'light',
  fullWidth = false,
  className,
  isOpen: controlledIsOpen,
  onOpenChange,
}: PopoverDisclosureProps) {
  const panelId = useId();
  const triggerId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [uncontrolledIsOpen, setUncontrolledIsOpen] = useState(false);
  const isOpen = controlledIsOpen ?? uncontrolledIsOpen;

  const setOpen = (next: boolean) => {
    if (controlledIsOpen === undefined) setUncontrolledIsOpen(next);
    onOpenChange?.(next);
  };
  // Given to render-function children, so it looks elements up by id instead of reading refs.
  const close = () => {
    // A control inside the panel (for example "Done") unmounts with the panel; keep focus on the trigger.
    const hadFocus = document.getElementById(panelId)?.contains(document.activeElement) ?? false;
    setOpen(false);
    if (hadFocus) document.getElementById(triggerId)?.focus();
  };

  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    const root = rootRef.current;
    const hadFocus = root?.contains(document.activeElement) ?? false;
    setOpen(false);
    if (hadFocus) triggerRef.current?.focus();
  });
  const onPointerDown = useEffectEvent((event: PointerEvent) => {
    const root = rootRef.current;
    if (root !== null && event.target instanceof Node && !root.contains(event.target)) setOpen(false);
  });
  const onFocusOut = useEffectEvent((event: FocusEvent) => {
    const root = rootRef.current;
    // A null relatedTarget is a click on something unfocusable; the pointer rule handles that.
    if (root !== null && event.relatedTarget instanceof Node && !root.contains(event.relatedTarget)) {
      setOpen(false);
    }
  });
  const onHistory = useEffectEvent(close);
  const onPanelClick = useEffectEvent((event: MouseEvent) => {
    if (event.target instanceof Element && event.target.closest('a') !== null) setOpen(false);
  });

  useEffect(() => {
    if (!isOpen) return undefined;
    const root = rootRef.current;
    const panel = panelRef.current;
    const handleKeyDown = (event: KeyboardEvent) => {
      onEscape(event);
    };
    const handlePointerDown = (event: PointerEvent) => {
      onPointerDown(event);
    };
    const handleFocusOut = (event: FocusEvent) => {
      onFocusOut(event);
    };
    const handlePanelClick = (event: MouseEvent) => {
      onPanelClick(event);
    };
    const handlePopState = () => {
      onHistory();
    };
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('popstate', handlePopState);
    document.addEventListener('pointerdown', handlePointerDown);
    root?.addEventListener('focusout', handleFocusOut);
    panel?.addEventListener('click', handlePanelClick);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('popstate', handlePopState);
      document.removeEventListener('pointerdown', handlePointerDown);
      root?.removeEventListener('focusout', handleFocusOut);
      panel?.removeEventListener('click', handlePanelClick);
    };
  }, [isOpen]);

  const panelContent = typeof children === 'function' ? children(close) : children;

  return (
    <div ref={rootRef} className={cx(styles.root, className)} data-full-width={fullWidth || undefined}>
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        className={styles.trigger}
        data-tone={tone}
        aria-expanded={isOpen}
        aria-controls={panelId}
        {...(accessibleName === undefined ? {} : { 'aria-label': accessibleName })}
        onClick={() => {
          setOpen(!isOpen);
        }}
      >
        {icon && <Icon icon={icon} size={20} />}
        <span className={styles.label} data-hide-below={hideLabelBelow}>
          {label}
        </span>
        {showChevron && <Icon icon={ChevronDown} size={16} className={styles.chevron} />}
      </button>
      <div
        ref={panelRef}
        id={panelId}
        className={styles.panel}
        data-align={align}
        hidden={!isOpen}
        {...(panelLabel === undefined ? {} : { role: 'region', 'aria-label': panelLabel })}
      >
        {panelContent}
      </div>
    </div>
  );
}
