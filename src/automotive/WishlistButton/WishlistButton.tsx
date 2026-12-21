import { Heart } from 'lucide-react';

import { IconButton } from '@/ui';

export interface WishlistButtonProps {
  /** Constant accessible name with the vehicle title and stock ID, for example "Save 2021 Toyota Sienta G, CCD-104501". */
  readonly label: string;
  readonly isSaved: boolean;
  readonly onToggle: () => void;
  readonly variant?: 'onPhoto' | 'inline' | undefined;
}

/** Save toggle. The name never changes; the saved state is exposed with aria-pressed and a filled heart. */
export function WishlistButton({ label, isSaved, onToggle, variant = 'onPhoto' }: WishlistButtonProps) {
  return (
    <IconButton
      icon={Heart}
      label={label}
      isPressed={isSaved}
      onPress={onToggle}
      variant={variant === 'onPhoto' ? 'onPhoto' : 'solid'}
    />
  );
}
