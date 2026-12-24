import { useIntl, type MessageDescriptor } from 'react-intl';
import { Link } from 'react-router';

import { CurrencySelect, LanguageSelect } from '@/features/locale';
import { Accordion, Container, Surface } from '@/ui';

import { guideHref } from './guides';
import { infoHref, quoteHref, sourcingHref } from './infoPages';
import { footerMessages as f, navMessages as n } from './messages';
import styles from './SiteFooter.module.css';

interface FooterLink {
  readonly label: MessageDescriptor;
  readonly href: string;
}

const groups: readonly {
  readonly id: string;
  readonly title: MessageDescriptor;
  readonly links: readonly FooterLink[];
}[] = [
  {
    id: 'company',
    title: f.company,
    links: [
      { label: n.about, href: infoHref('about') },
      { label: f.story, href: infoHref('story') },
      { label: n.reviews, href: infoHref('reviews') },
      { label: n.contact, href: infoHref('contact') },
    ],
  },
  {
    id: 'market',
    title: f.marketplace,
    links: [
      { label: n.allStock, href: '/?browse=all' },
      { label: n.latest, href: '/#latest-heading' },
      { label: n.premium, href: '/#premium-heading' },
      { label: n.findCar, href: sourcingHref },
    ],
  },
  {
    id: 'buying',
    title: f.buying,
    links: [
      { label: n.howToBuy, href: guideHref('how-to-buy') },
      { label: n.shippingGuide, href: guideHref('shipping') },
      { label: n.payments, href: infoHref('payments') },
      { label: n.faq, href: infoHref('faq') },
      { label: n.requestQuote, href: quoteHref },
    ],
  },
  {
    id: 'hubs',
    title: f.hubs,
    links: [
      { label: f.stockJapan, href: '/?location=JP' },
      { label: f.ports, href: '/#shipping-heading' },
    ],
  },
  {
    id: 'support',
    title: f.supportGroup,
    links: [
      { label: n.assistant, href: infoHref('assistant') },
      { label: n.whatsapp, href: infoHref('whatsapp') },
      { label: n.concierge, href: infoHref('concierge') },
      { label: n.portal, href: infoHref('portal') },
    ],
  },
  {
    id: 'legal',
    title: f.legal,
    links: [
      { label: f.terms, href: infoHref('terms') },
      { label: f.privacy, href: infoHref('privacy') },
      { label: f.cookies, href: infoHref('cookies') },
      { label: f.credits, href: infoHref('image-credits') },
    ],
  },
];

/** Footer: six link groups, accordions on phones and open columns from 48em. */
export function SiteFooter() {
  const intl = useIntl();
  return (
    <Surface as="footer" tone="dark" className={styles.footer}>
      <Container>
        <h2 className="cc-visually-hidden">{intl.formatMessage(f.title)}</h2>
        <Accordion
          tone="dark"
          staticFrom="md"
          headingLevel={3}
          className={styles.groups}
          items={groups.map((group) => ({
            id: group.id,
            title: intl.formatMessage(group.title),
            content: (
              <ul className={styles.links}>
                {group.links.map((link) => (
                  <li key={link.href + String(link.label.id)}>
                    <Link className={styles.link} to={link.href}>
                      {intl.formatMessage(link.label)}
                    </Link>
                  </li>
                ))}
              </ul>
            ),
          }))}
        />
        <div className={styles.bottom}>
          <div className={styles.locale}>
            <LanguageSelect />
            <CurrencySelect />
          </div>
          <p className={styles.note}>{intl.formatMessage(f.demo)}</p>
          <p className={styles.note}>{intl.formatMessage(f.copyright, { year: '2026' })}</p>
        </div>
      </Container>
    </Surface>
  );
}
