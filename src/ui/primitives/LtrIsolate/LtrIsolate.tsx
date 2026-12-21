import type { ReactNode } from 'react';

export interface LtrIsolateProps {
  readonly children: ReactNode;
  readonly className?: string | undefined;
}

/**
 * Keeps left-to-right fragments (stock IDs, model codes, prices, email
 * addresses, phone numbers) in the right order inside right-to-left text.
 */
export function LtrIsolate({ children, className }: LtrIsolateProps) {
  return (
    <bdi dir="ltr" className={className}>
      {children}
    </bdi>
  );
}
