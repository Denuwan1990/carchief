import { CircleHelp, GitCompareArrows, Globe, MapPin, Search } from 'lucide-react';
import { useIntl } from 'react-intl';
import { Link } from 'react-router';

import { useToast } from '@/features/announcements';
import { useCompare } from '@/features/compare';
import {
  DestinationFields,
  destinationMessages,
  useDestination,
  useDestinationNames,
} from '@/features/destination';
import { CurrencySelect, LanguageSelect, useCurrency, useLanguage } from '@/features/locale';
import { Button, ButtonLink, Container, PopoverDisclosure } from '@/ui';

import { navMessages as n } from '../messages';
import { LinkList } from './LinkList';
import { MobileMenu } from './MobileMenu';
import { accountLinks, helpLinks, navGroups } from './navGroups';
import { SavedMenu } from './SavedMenu';
import styles from './SiteHeader.module.css';

/** The brand name is never translated. */
const BRAND_NAME = 'CarChief';

/** The compare tray's id; the header Compare entry moves focus to it. */
export const COMPARE_TRAY_ID = 'compare-tray';

function DestinationMenu({ inBar = false }: { readonly inBar?: boolean }) {
  const intl = useIntl();
  const { port } = useDestination();
  const { portName } = useDestinationNames();
  return (
    <PopoverDisclosure
      label={intl.formatMessage(n.shipTo, { port: port === null ? 'none' : portName(port) })}
      icon={MapPin}
      align={inBar ? 'start' : 'end'}
      panelLabel={intl.formatMessage(n.destinationPanel)}
      fullWidth={inBar}
    >
      {(close) => (
        <div className={styles.panelBody}>
          <DestinationFields />
          <Button variant="secondary" size="sm" onPress={close}>
            {intl.formatMessage(destinationMessages.done)}
          </Button>
        </div>
      )}
    </PopoverDisclosure>
  );
}

/**
 * Site header. Menus are disclosure panels of ordinary links,
 * not ARIA menus. Every entry leads somewhere: a homepage anchor, a search,
 * or a labelled interim page for journeys that later phases build.
 */
export function SiteHeader() {
  const intl = useIntl();
  const compare = useCompare();
  const { notify } = useToast();
  const { language } = useLanguage();
  const { currency } = useCurrency();
  const localeLabel = intl.formatMessage(n.localeTrigger, {
    language: language.toUpperCase(),
    currency: currency.code,
  });

  const help = (
    <PopoverDisclosure label={intl.formatMessage(n.help)} icon={CircleHelp} hideLabelBelow="md" align="end">
      <LinkList links={helpLinks} />
    </PopoverDisclosure>
  );

  return (
    <header className={styles.header}>
      {/* From 80em a utility row holds destination, locale, help and account, so the main row keeps its labels. */}
      <div className={styles.utility}>
        <Container className={styles.utilityRow}>
          <DestinationMenu />
          <PopoverDisclosure
            label={localeLabel}
            accessibleName={`${localeLabel}, ${intl.formatMessage(n.locale)}`}
            icon={Globe}
            align="end"
            panelLabel={intl.formatMessage(n.locale)}
          >
            <div className={styles.panelBody}>
              <LanguageSelect />
              <CurrencySelect />
            </div>
          </PopoverDisclosure>
          {help}
          <div className={styles.account}>
            <ButtonLink variant="text" size="sm" href={accountLinks[0]?.href ?? '/'}>
              {intl.formatMessage(n.signIn)}
            </ButtonLink>
            <ButtonLink variant="outline" size="sm" href={accountLinks[1]?.href ?? '/'}>
              {intl.formatMessage(n.register)}
            </ButtonLink>
          </div>
        </Container>
      </div>
      <Container className={styles.row}>
        <Link to="/" className={styles.wordmark} aria-label={intl.formatMessage(n.home)}>
          <span translate="no">{BRAND_NAME}</span>
        </Link>
        <nav aria-label={intl.formatMessage(n.main)} className={styles.desktopNav}>
          <ul className={styles.navList}>
            {navGroups.map((group) => (
              <li key={group.id}>
                <PopoverDisclosure label={intl.formatMessage(group.label)}>
                  <LinkList links={group.links} />
                </PopoverDisclosure>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.tools}>
          <div className={styles.desktopOnly}>
            <Button
              variant="text"
              startIcon={GitCompareArrows}
              accessibleName={intl.formatMessage(n.compareCount, { count: compare.selection.length })}
              onPress={() => {
                const tray = document.getElementById(COMPARE_TRAY_ID);
                if (tray === null) notify({ tone: 'info', message: intl.formatMessage(n.compareEmpty) });
                else tray.focus();
              }}
            >
              {intl.formatMessage(n.compare)}
            </Button>
          </div>
          <ButtonLink
            variant="text"
            href="/#vehicle-search"
            startIcon={Search}
            accessibleName={intl.formatMessage(n.searchName)}
            className={styles.search}
          >
            <span className={styles.hideOnPhone}>{intl.formatMessage(n.search)}</span>
          </ButtonLink>
          <SavedMenu />
          {/* Below 48em Help lives in the menu drawer, which keeps the phone header inside 320 px. */}
          <div className={styles.tabletOnly}>{help}</div>
          <div className={styles.belowDesktop}>
            <MobileMenu />
          </div>
        </div>
      </Container>
      {/* Below 80em the destination has its own full-width bar, so the row keeps visible labels in every language. */}
      <div className={styles.destinationBar}>
        <Container>
          <DestinationMenu inBar />
        </Container>
      </div>
    </header>
  );
}
