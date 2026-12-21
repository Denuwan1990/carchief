import { useIntl } from 'react-intl';
import { Link } from 'react-router';

import type { NavLink } from './navGroups';
import styles from './SiteHeader.module.css';

/** A plain list of links inside a menu panel or the mobile menu. */
export function LinkList({
  links,
  onNavigate,
}: {
  readonly links: readonly NavLink[];
  readonly onNavigate?: () => void;
}) {
  const intl = useIntl();
  return (
    <ul className={styles.linkList}>
      {links.map((link) => (
        <li key={link.href}>
          <Link className={styles.menuLink} to={link.href} onClick={onNavigate}>
            {intl.formatMessage(link.label)}
          </Link>
        </li>
      ))}
    </ul>
  );
}
