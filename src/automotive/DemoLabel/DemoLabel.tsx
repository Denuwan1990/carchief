import { Info } from 'lucide-react';

import { Icon } from '@/ui';

import styles from './DemoLabel.module.css';

export interface DemoLabelProps {
  /** Translated text, for example "Demonstration price". */
  readonly children: string;
}

/** Marks synthetic prices, availability and estimates so demonstration data never reads as live stock. */
export function DemoLabel({ children }: DemoLabelProps) {
  return (
    <span className={styles.demoLabel}>
      <Icon icon={Info} size={16} />
      {children}
    </span>
  );
}
