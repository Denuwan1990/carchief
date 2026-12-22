import type { MessageDescriptor } from 'react-intl';

import { guideHref } from '../guides';
import { infoHref, quoteHref, sourcingHref } from '../infoPages';
import { navMessages as n } from '../messages';

export interface NavLink {
  readonly label: MessageDescriptor;
  readonly href: string;
}

export interface NavGroup {
  readonly id: 'inventory' | 'explore' | 'support';
  readonly label: MessageDescriptor;
  readonly links: readonly NavLink[];
}

/** Header menus. Journeys that later phases build open labelled interim pages. */
export const navGroups: readonly NavGroup[] = [
  {
    id: 'inventory',
    label: n.inventory,
    links: [
      { label: n.allStock, href: '/?browse=all' },
      { label: n.latest, href: '/#latest-heading' },
      { label: n.premium, href: '/#premium-heading' },
      { label: n.findCar, href: sourcingHref },
    ],
  },
  {
    id: 'explore',
    label: n.explore,
    links: [
      { label: n.howToBuy, href: guideHref('how-to-buy') },
      { label: n.shippingGuide, href: guideHref('shipping') },
      { label: n.payments, href: infoHref('payments') },
      { label: n.requestQuote, href: quoteHref },
    ],
  },
  {
    id: 'support',
    label: n.support,
    links: [
      { label: n.about, href: infoHref('about') },
      { label: n.faq, href: infoHref('faq') },
      { label: n.reviews, href: infoHref('reviews') },
      { label: n.contact, href: infoHref('contact') },
      { label: n.concierge, href: infoHref('concierge') },
    ],
  },
];

export const helpLinks: readonly NavLink[] = [
  { label: n.assistant, href: infoHref('assistant') },
  { label: n.whatsapp, href: infoHref('whatsapp') },
];

export const accountLinks: readonly NavLink[] = [
  { label: n.signIn, href: infoHref('signin') },
  { label: n.register, href: infoHref('register') },
  { label: n.portal, href: infoHref('portal') },
];
