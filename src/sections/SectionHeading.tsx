import type { ReactNode } from 'react';

import styles from './SectionHeading.module.css';

export interface SectionHeadingProps {
  readonly id: string;
  readonly title: string;
  readonly description?: ReactNode;
  /** A link or button beside the heading, for example "View all stock". */
  readonly action?: ReactNode;
}

/** Section title (h2) with an optional description and action, shared by homepage sections. */
export function SectionHeading({ id, title, description, action }: SectionHeadingProps) {
  return (
    <div className={styles.heading}>
      <div className={styles.text}>
        <h2 id={id} className={styles.title} tabIndex={-1}>
          {title}
        </h2>
        {description !== undefined && <p className={styles.description}>{description}</p>}
      </div>
      {action !== undefined && <div className={styles.action}>{action}</div>}
    </div>
  );
}
