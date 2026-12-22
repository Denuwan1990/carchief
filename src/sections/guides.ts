import { defineMessages, type MessageDescriptor } from 'react-intl';

/** Guide pages. Content is general and neutral: no rates, timings or guarantees. */
export const guideSlugs = ['how-to-buy', 'auctions', 'shipping', 'price-includes'] as const;
export type GuideSlug = (typeof guideSlugs)[number];

export function isGuideSlug(value: string | undefined): value is GuideSlug {
  return guideSlugs.some((slug) => slug === value);
}

export const guideHref = (slug: GuideSlug) => `/guides/${slug}`;

const g = defineMessages({
  indexTitle: { id: 'guide.indexTitle', defaultMessage: 'Buying guides' },
  indexIntro: {
    id: 'guide.indexIntro',
    defaultMessage: 'Short, general guides to buying a used vehicle from abroad.',
  },
  demoNote: {
    id: 'guide.demoNote',
    defaultMessage:
      'General guidance for a demonstration. Rules and costs differ by country, so confirm current details with CarChief before you buy.',
  },
  nextTitle: { id: 'guide.nextTitle', defaultMessage: 'Next steps' },
  quote: { id: 'guide.quote', defaultMessage: 'Request a quote' },
  sourcing: { id: 'guide.sourcing', defaultMessage: 'Find a car for me' },
  allGuides: { id: 'guide.allGuides', defaultMessage: 'All guides' },

  buyTitle: { id: 'guide.buy.title', defaultMessage: 'How to buy a vehicle from abroad' },
  buyIntro: {
    id: 'guide.buy.intro',
    defaultMessage:
      'Buying a used vehicle from another country follows the same steps for most destinations.',
  },
  buy1: { id: 'guide.buy.find', defaultMessage: 'Find a vehicle' },
  buy1Body: {
    id: 'guide.buy.findBody',
    defaultMessage:
      'Search the stock by make, model, price or stock ID, or describe the car and ask for it to be found.',
  },
  buy2: { id: 'guide.buy.quote', defaultMessage: 'Request a quote' },
  buy2Body: {
    id: 'guide.buy.quoteBody',
    defaultMessage:
      'A quote for a stock ID sets out the vehicle price and what delivery to your port would cost.',
  },
  buy3: { id: 'guide.buy.confirm', defaultMessage: 'Confirm your purchase' },
  buy3Body: {
    id: 'guide.buy.confirmBody',
    defaultMessage: 'When you accept a quote, the payment steps and documents are agreed with you directly.',
  },
  buy4: { id: 'guide.buy.ship', defaultMessage: 'Export and shipping' },
  buy4Body: {
    id: 'guide.buy.shipBody',
    defaultMessage: 'The vehicle is prepared for export and booked on a sailing to the port you chose.',
  },
  buy5: { id: 'guide.buy.arrive', defaultMessage: 'Arrival and clearance' },
  buy5Body: {
    id: 'guide.buy.arriveBody',
    defaultMessage:
      'Import duty and port charges follow the rules of your country. A local clearing agent can help.',
  },

  auctionTitle: { id: 'guide.auction.title', defaultMessage: 'Buying at auction' },
  auctionIntro: {
    id: 'guide.auction.intro',
    defaultMessage:
      'Many used vehicles in Japan are sold through dealer auctions that buyers abroad cannot join directly.',
  },
  auction1: { id: 'guide.auction.how', defaultMessage: 'How auction buying works' },
  auction1Body: {
    id: 'guide.auction.howBody',
    defaultMessage:
      'You describe the vehicle and your highest price. An exporter with auction access bids for you.',
  },
  auction2: { id: 'guide.auction.sheet', defaultMessage: 'Reading an auction sheet' },
  auction2Body: {
    id: 'guide.auction.sheetBody',
    defaultMessage:
      'An auction sheet records a condition grade and notes from the inspector. Ask for any sheet to be explained.',
  },
  auction3: { id: 'guide.auction.lost', defaultMessage: 'If a bid is not won' },
  auction3Body: {
    id: 'guide.auction.lostBody',
    defaultMessage:
      'Prices at auction can rise above your limit. The search can then continue with similar vehicles.',
  },

  shipTitle: { id: 'guide.ship.title', defaultMessage: 'Shipping to your port' },
  shipIntro: {
    id: 'guide.ship.intro',
    defaultMessage: 'Your choice of port affects the cost of shipping and how the vehicle reaches you.',
  },
  ship1: { id: 'guide.ship.port', defaultMessage: 'Choosing a port' },
  ship1Body: {
    id: 'guide.ship.portBody',
    defaultMessage: 'Choose the port of arrival nearest to where the vehicle will be registered.',
  },
  ship2: { id: 'guide.ship.method', defaultMessage: 'How vehicles travel' },
  ship2Body: {
    id: 'guide.ship.methodBody',
    defaultMessage:
      'Vehicles usually travel on roll-on roll-off ships or in containers. A quote says which applies.',
  },
  ship3: { id: 'guide.ship.documents', defaultMessage: 'Documents' },
  ship3Body: {
    id: 'guide.ship.documentsBody',
    defaultMessage:
      'An export certificate, a bill of lading and an invoice are usual. Your country may ask for more.',
  },
  ship4: { id: 'guide.ship.timing', defaultMessage: 'Timing' },
  ship4Body: {
    id: 'guide.ship.timingBody',
    defaultMessage:
      'Sailing schedules change with the route and the season, so a quote confirms the expected timing.',
  },

  priceTitle: { id: 'guide.price.title', defaultMessage: 'What a price includes' },
  priceIntro: {
    id: 'guide.price.intro',
    defaultMessage: 'A listed price and a quoted price can cover different things. This is what to check.',
  },
  price1: { id: 'guide.price.listed', defaultMessage: 'The listed price' },
  price1Body: {
    id: 'guide.price.listedBody',
    defaultMessage: 'The price on a vehicle card is for the vehicle. Delivery is added in your quote.',
  },
  price2: { id: 'guide.price.quote', defaultMessage: 'What a quote adds' },
  price2Body: {
    id: 'guide.price.quoteBody',
    defaultMessage:
      'A quote can add shipping to your chosen port, so you can compare the full cost before you decide.',
  },
  price3: { id: 'guide.price.extra', defaultMessage: 'Costs on arrival' },
  price3Body: {
    id: 'guide.price.extraBody',
    defaultMessage:
      'Import duty, taxes, port charges and registration are set by your country and are usually paid there.',
  },
  price4: { id: 'guide.price.currency', defaultMessage: 'Currency' },
  price4Body: {
    id: 'guide.price.currencyBody',
    defaultMessage:
      'Prices on this site use a fixed demonstration rate. A quote states the currency you would pay in.',
  },
});

export const guideMessages = g;

export interface GuideContent {
  readonly title: MessageDescriptor;
  readonly intro: MessageDescriptor;
  readonly sections: readonly (readonly [MessageDescriptor, MessageDescriptor])[];
}

export const guides: Record<GuideSlug, GuideContent> = {
  'how-to-buy': {
    title: g.buyTitle,
    intro: g.buyIntro,
    sections: [
      [g.buy1, g.buy1Body],
      [g.buy2, g.buy2Body],
      [g.buy3, g.buy3Body],
      [g.buy4, g.buy4Body],
      [g.buy5, g.buy5Body],
    ],
  },
  auctions: {
    title: g.auctionTitle,
    intro: g.auctionIntro,
    sections: [
      [g.auction1, g.auction1Body],
      [g.auction2, g.auction2Body],
      [g.auction3, g.auction3Body],
    ],
  },
  shipping: {
    title: g.shipTitle,
    intro: g.shipIntro,
    sections: [
      [g.ship1, g.ship1Body],
      [g.ship2, g.ship2Body],
      [g.ship3, g.ship3Body],
      [g.ship4, g.ship4Body],
    ],
  },
  'price-includes': {
    title: g.priceTitle,
    intro: g.priceIntro,
    sections: [
      [g.price1, g.price1Body],
      [g.price2, g.price2Body],
      [g.price3, g.price3Body],
      [g.price4, g.price4Body],
    ],
  },
};
