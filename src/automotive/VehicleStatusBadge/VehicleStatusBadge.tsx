import { BadgeCheck, CircleSlash, Clock, Sparkles, TrendingDown, type LucideIcon } from 'lucide-react';

import { Badge } from '@/ui';
import type { VehicleStatus } from '@/domain';

import styles from './VehicleStatusBadge.module.css';

const icons: Record<VehicleStatus, LucideIcon> = {
  inStock: BadgeCheck,
  newArrival: Sparkles,
  priceReduced: TrendingDown,
  reserved: Clock,
  unavailable: CircleSlash,
};

export interface VehicleStatusBadgeProps {
  readonly status: VehicleStatus;
  /** Translated status text. The icon is decorative: status is never shown by colour alone. */
  readonly label: string;
}

/** Availability status of a vehicle, using the availability colour roles. */
export function VehicleStatusBadge({ status, label }: VehicleStatusBadgeProps) {
  return (
    <Badge tone="neutral" icon={icons[status]} className={styles[status]}>
      {label}
    </Badge>
  );
}
