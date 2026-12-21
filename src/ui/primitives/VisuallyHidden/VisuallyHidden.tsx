import type { ReactNode } from 'react';

export interface VisuallyHiddenProps {
  readonly children: ReactNode;
}

/** Text that screen readers announce but sighted users do not see (uses the global cc-visually-hidden utility). */
export function VisuallyHidden({ children }: VisuallyHiddenProps) {
  return <span className="cc-visually-hidden">{children}</span>;
}
