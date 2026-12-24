import { Menu } from 'lucide-react';
import { useEffect, useEffectEvent, useRef } from 'react';
import { useIntl } from 'react-intl';
import { useLocation } from 'react-router';

import { useToast } from '@/features/announcements';
import { useCompare } from '@/features/compare';
import { CurrencySelect, LanguageSelect } from '@/features/locale';
import { useUntilNavigation } from '@/features/vehicle-collection';
import { Button, Dialog } from '@/ui';

import { navMessages as n } from '../messages';
import { LinkList } from './LinkList';
import { accountLinks, helpLinks, navGroups } from './navGroups';
import styles from './SiteHeader.module.css';
import { useOpenCompare } from './useOpenCompare';

/**
 * Runs once the menu has left the page, when React Aria has given focus back
 * to the menu button (it does so in the next frame). Focus that moves on
 * earlier would be taken back.
 */
function AfterMenu({ onGone }: { readonly onGone: () => void }) {
  const run = useEffectEvent(onGone);
  useEffect(
    () => () => {
      requestAnimationFrame(() => {
        requestAnimationFrame(run);
      });
    },
    [],
  );
  return null;
}

/**
 * The menu below 80em: a drawer with every header destination, Compare,
 * language, currency and account links. It closes when the address changes, also with
 * the browser's Back button.
 */
export function MobileMenu() {
  const intl = useIntl();
  const { dismissPassing } = useToast();
  const [opened, setOpened] = useUntilNavigation<true>();
  const { selection } = useCompare();
  const openCompare = useOpenCompare();
  const { key } = useLocation();
  /**
   * Set by the Compare entry, which acts when the menu has gone: the history
   * entry it was pressed on. Going to another page, or opening the menu again,
   * is the newer wish.
   */
  const compareFrom = useRef<string | null>(null);
  return (
    <Dialog
      variant="drawer"
      title={intl.formatMessage(n.menuTitle)}
      closeLabel={intl.formatMessage(n.close)}
      isOpen={opened === true}
      onOpenChange={(open) => {
        if (open) {
          dismissPassing();
          compareFrom.current = null;
        }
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
          <AfterMenu
            onGone={() => {
              const from = compareFrom.current;
              compareFrom.current = null;
              if (from === key) openCompare();
            }}
          />
          {navGroups.map((group) => (
            <section key={group.id} className={styles.mobileGroup}>
              <h3 className={styles.mobileGroupTitle}>{intl.formatMessage(group.label)}</h3>
              {group.id === 'inventory' && (
                <button
                  type="button"
                  className={styles.menuAction}
                  onClick={() => {
                    compareFrom.current = key;
                    close();
                  }}
                >
                  {intl.formatMessage(n.compareCount, { count: selection.length })}
                </button>
              )}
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
