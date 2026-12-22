import { useIntl } from 'react-intl';
import { Link } from 'react-router';

import { vehicleMessages as m } from './messages';

/** Says that a photograph shows the model and not the listed vehicle, and links to its credit. */
export function PhotoNote({ className }: { readonly className?: string | undefined }) {
  const intl = useIntl();
  const note = intl.formatMessage(m.photoNote);
  const credits = intl.formatMessage(m.photoCredits);
  return (
    <p className={className}>
      {note} <Link to="/info/image-credits">{credits}</Link>
    </p>
  );
}
