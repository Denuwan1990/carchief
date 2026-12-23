import { useIntl } from 'react-intl';
import { Link } from 'react-router';

import type { VehicleImage } from '@/domain';

import { vehicleMessages as m } from './messages';

export interface PhotoNoteProps {
  /** A representative photograph (see `isRepresentativePhoto`). */
  readonly image: VehicleImage;
  readonly className?: string | undefined;
}

/** Says that a photograph shows the model and not the listed vehicle, and links to its credit when it has one. */
export function PhotoNote({ image, className }: PhotoNoteProps) {
  const intl = useIntl();
  const note = intl.formatMessage(m.photoNote);
  const credits = intl.formatMessage(m.photoCredits);
  return (
    <p className={className}>
      {note} {image.licenceId !== undefined && <Link to="/info/image-credits">{credits}</Link>}
    </p>
  );
}
