import { Ban, Check, Plus } from 'lucide-react';
import { useId } from 'react';

import { Button } from '@/ui';

import styles from './CompareButton.module.css';

export interface CompareButtonProps {
  /** Visible label, constant in both states (for example "Compare"). */
  readonly label: string;
  /** Full name that starts with the visible label, for example "Compare 2021 Toyota Sienta G, CCD-104501". */
  readonly accessibleName: string;
  readonly isCompared: boolean;
  /**
   * Set when the comparison is full and this vehicle is not in it. The button
   * becomes unavailable (`aria-disabled`, still focusable, presses ignored)
   * and this text becomes its description for assistive technology. It is not
   * repeated visually on every card: the comparison tray (C6a) shows the
   * collection-level message. A compared vehicle can always be removed.
   */
  readonly limitMessage?: string | undefined;
  readonly onToggle: () => void;
}

/** Comparison toggle with a constant visible label, aria-pressed state and an unavailable state at the limit. */
export function CompareButton({
  label,
  accessibleName,
  isCompared,
  limitMessage,
  onToggle,
}: CompareButtonProps) {
  const messageId = useId();
  const isUnavailable = !isCompared && limitMessage !== undefined;
  return (
    <div className={styles.compare}>
      <Button
        variant="outline"
        size="sm"
        startIcon={isCompared ? Check : isUnavailable ? Ban : Plus}
        isPressed={isCompared}
        isUnavailable={isUnavailable}
        accessibleName={accessibleName}
        describedBy={isUnavailable ? messageId : undefined}
        onPress={onToggle}
        fullWidth
      >
        {label}
      </Button>
      {isUnavailable && (
        <span id={messageId} className="cc-visually-hidden">
          {limitMessage}
        </span>
      )}
    </div>
  );
}
