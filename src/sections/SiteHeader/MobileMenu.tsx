import { Menu } from 'lucide-react';
import { useIntl } from 'react-intl';

import { useToast } from '@/features/announcements';
import { CurrencySelect, LanguageSelect } from '@/features/locale';
import { useUntilNavigation } from '@/features/vehicle-collection';
import { Button, Dialog } from '@/ui';

import { navMessages as n } from '../messages';
import { LinkList } from './LinkList';
import { accountLinks, helpLinks, navGroups } from './navGroups';
import styles from './SiteHeader.module.css';

/**
 * The menu below 80em: a drawer with every header destination, language,
 * currency and account links. It closes when the address changes, also with
 * the browser's Back button.
 */
export function MobileMenu() {
  const intl = useIntl();
  const { dismissPassing } = useToast();
  const [opened, setOpened] = useUntilNavigation<true>();
  return (
    <Dialog
      variant="drawer"
      title={intl.formatMessage(n.menuTitle)}
      closeLabel={intl.formatMessage(n.close)}
      isOpen={opened === true}
      onOpenChange={(open) => {
        if (open) dismissPassing();
        setOpened(open ? true : null);
      }}
      trigger={
        <Button variant="text" startIcon={Menu} accessibleName={intl.formatMessage(n.menu)}>
          {/* The icon carries the trigger on a phone; the word returns from 48em where there is room. */}
          <span className={styles.hideOnPhone}>{intl.formatMessage(n.menu)}</span>
        </Button>
      }
    >
      {(close) => (
        <nav aria-label={intl.formatMessage(n.main)} className={styles.mobileNav}>
          {navGroups.map((group) => (
            <section key={group.id} className={styles.mobileGroup}>
              <h3 className={styles.mobileGroupTitle}>{intl.formatMessage(group.label)}</h3>
              <LinkList links={group.links} onNavigate={close} />
            </section>
          ))}
          <section className={styles.mobileGroup}>
            <h3 className={styles.mobileGroupTitle}>{intl.formatMessage(n.help)}</h3>
            <LinkList links={helpLinks} onNavigate={close} />
          </section>
          <section className={styles.mobileGroup}>
            <h3 className={styles.mobileGroupTitle}>{intl.formatMessage(n.locale)}</h3>
            <div className={styles.localeFields}>
              <LanguageSelect />
              <CurrencySelect />
            </div>
          </section>
          <section className={styles.mobileGroup}>
            <h3 className={styles.mobileGroupTitle}>{intl.formatMessage(n.account)}</h3>
            <LinkList links={accountLinks} onNavigate={close} />
          </section>
        </nav>
      )}
    </Dialog>
  );
}
