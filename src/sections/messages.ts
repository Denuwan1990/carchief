import { defineMessages, type NoMessageValues } from 'react-intl';

type None = NoMessageValues;

/** Header, navigation menus, mobile menu and help. */
export const navMessages = defineMessages<{
  main: None;
  home: None;
  inventory: None;
  explore: None;
  support: None;
  compare: None;
  compareCount: { count: number };
  compareEmpty: None;
  saved: None;
  savedCount: { count: number };
  savedTitle: None;
  savedEmpty: None;
  savedRemove: { title: string; stockId: string };
  allStock: None;
  latest: None;
  premium: None;
  findCar: None;
  requestQuote: None;
  howToBuy: None;
  shippingGuide: None;
  payments: None;
  about: None;
  faq: None;
  reviews: None;
  contact: None;
  concierge: None;
  search: None;
  searchName: None;
  help: None;
  assistant: None;
  whatsapp: None;
  signIn: None;
  register: None;
  account: None;
  portal: None;
  menu: None;
  menuTitle: None;
  close: None;
  locale: None;
  localeTrigger: { language: string; currency: string };
  shipTo: { port: string };
  destinationPanel: None;
}>({
  main: { id: 'nav.main', defaultMessage: 'Main' },
  home: { id: 'nav.home', defaultMessage: 'CarChief home' },
  inventory: { id: 'nav.inventory', defaultMessage: 'Inventory' },
  explore: { id: 'nav.explore', defaultMessage: 'Explore' },
  support: { id: 'nav.support', defaultMessage: 'Support' },
  compare: { id: 'nav.compare', defaultMessage: 'Compare' },
  compareCount: {
    id: 'nav.compareCount',
    defaultMessage: '{count, plural, =0 {Compare} other {Compare, # selected}}',
  },
  compareEmpty: {
    id: 'nav.compareEmpty',
    defaultMessage: 'Nothing to compare yet. Use Compare on any vehicle card to add up to three vehicles.',
  },
  saved: { id: 'nav.saved', defaultMessage: 'Saved' },
  savedCount: {
    id: 'nav.savedCount',
    defaultMessage: '{count, plural, =0 {Saved} one {Saved, # vehicle} other {Saved, # vehicles}}',
  },
  savedTitle: { id: 'nav.savedTitle', defaultMessage: 'Saved vehicles' },
  savedEmpty: {
    id: 'nav.savedEmpty',
    defaultMessage: 'No saved vehicles yet. Use the heart on a vehicle card. Your list lasts for this visit.',
  },
  savedRemove: { id: 'nav.savedRemove', defaultMessage: 'Remove {title}, {stockId}, from saved vehicles' },
  allStock: { id: 'nav.allStock', defaultMessage: 'All stock' },
  latest: { id: 'nav.latest', defaultMessage: 'Latest arrivals' },
  premium: { id: 'nav.premium', defaultMessage: 'Premium Collection' },
  findCar: { id: 'nav.findCar', defaultMessage: 'Find a car for me' },
  requestQuote: { id: 'nav.requestQuote', defaultMessage: 'Request a quote' },
  howToBuy: { id: 'nav.howToBuy', defaultMessage: 'How to buy' },
  shippingGuide: { id: 'nav.shippingGuide', defaultMessage: 'Shipping guide' },
  payments: { id: 'nav.payments', defaultMessage: 'Payments' },
  about: { id: 'nav.about', defaultMessage: 'About' },
  faq: { id: 'nav.faq', defaultMessage: 'FAQ' },
  reviews: { id: 'nav.reviews', defaultMessage: 'Reviews' },
  contact: { id: 'nav.contact', defaultMessage: 'Contact' },
  concierge: { id: 'nav.concierge', defaultMessage: 'Concierge desk' },
  search: { id: 'nav.search', defaultMessage: 'Search' },
  searchName: { id: 'nav.searchName', defaultMessage: 'Search by make, model or stock ID' },
  help: { id: 'nav.help', defaultMessage: 'Help' },
  assistant: { id: 'nav.assistant', defaultMessage: 'Ask the assistant' },
  whatsapp: { id: 'nav.whatsapp', defaultMessage: 'Chat on WhatsApp' },
  signIn: { id: 'nav.signIn', defaultMessage: 'Sign in' },
  register: { id: 'nav.register', defaultMessage: 'Register' },
  account: { id: 'nav.account', defaultMessage: 'Account' },
  portal: { id: 'nav.portal', defaultMessage: 'Customer portal' },
  menu: { id: 'nav.menu', defaultMessage: 'Menu' },
  menuTitle: { id: 'nav.menuTitle', defaultMessage: 'Menu' },
  close: { id: 'nav.close', defaultMessage: 'Close' },
  locale: { id: 'nav.locale', defaultMessage: 'Language and currency' },
  localeTrigger: { id: 'nav.localeTrigger', defaultMessage: '{language} · {currency}' },
  shipTo: {
    id: 'nav.shipTo',
    defaultMessage: '{port, select, none {Ship to: choose a port} other {Ship to {port}}}',
  },
  destinationPanel: { id: 'nav.destinationPanel', defaultMessage: 'Destination' },
});

export const announcementMessages = defineMessages<{
  region: None;
  one: None;
  oneShort: None;
  two: None;
  twoShort: None;
  three: None;
  threeShort: None;
  four: None;
  fourShort: None;
  position: { n: number; total: number; text: string };
  play: None;
  pause: None;
  previous: None;
  next: None;
  slide: { n: number; total: number };
}>({
  region: { id: 'announce.region', defaultMessage: 'Announcements' },
  one: { id: 'announce.one', defaultMessage: 'Next vessel departures: ask for current dates to your port.' },
  oneShort: { id: 'announce.oneShort', defaultMessage: 'Ask for next sailing dates.' },
  two: {
    id: 'announce.two',
    defaultMessage: 'New arrivals are added to Latest arrivals as they are listed.',
  },
  twoShort: { id: 'announce.twoShort', defaultMessage: 'New arrivals added as listed.' },
  three: {
    id: 'announce.three',
    defaultMessage: 'Buyer protection: ask how your payment is handled before you confirm.',
  },
  threeShort: { id: 'announce.threeShort', defaultMessage: 'Ask how payment is handled.' },
  four: {
    id: 'announce.four',
    defaultMessage: 'Shipping more than one vehicle? Ask about multi-vehicle freight.',
  },
  fourShort: { id: 'announce.fourShort', defaultMessage: 'Ask about multi-vehicle freight.' },
  position: {
    id: 'announce.position',
    defaultMessage: 'Announcement {n, number} of {total, number}: {text}',
  },
  play: { id: 'announce.play', defaultMessage: 'Play announcements' },
  pause: { id: 'announce.pause', defaultMessage: 'Pause announcements' },
  previous: { id: 'announce.previous', defaultMessage: 'Previous announcement' },
  next: { id: 'announce.next', defaultMessage: 'Next announcement' },
  slide: { id: 'announce.slide', defaultMessage: 'Announcement {n, number} of {total, number}' },
});

export const heroMessages = defineMessages<{
  region: None;
  carousel: None;
  slideRole: None;
  h1: None;
  s1Title: None;
  s1Support: None;
  s2Title: None;
  s2Support: None;
  s3Title: None;
  s3Support: { port: string };
  browse: None;
  requestQuote: None;
  exploreStock: None;
  getQuote: None;
  cantFind: None;
  play: None;
  pause: None;
  previous: None;
  next: None;
  slide: { n: number; total: number };
  photoNote: None;
  vehiclesNote: None;
}>({
  region: { id: 'hero.region', defaultMessage: 'Featured stories' },
  carousel: { id: 'hero.carousel', defaultMessage: 'carousel' },
  slideRole: { id: 'hero.slideRole', defaultMessage: 'slide' },
  h1: { id: 'hero.h1', defaultMessage: 'Find vehicles from Japan' },
  s1Title: { id: 'hero.s1Title', defaultMessage: 'Explore stock from Japan' },
  s1Support: {
    id: 'hero.s1Support',
    defaultMessage: 'Inspection information is shown with each vehicle when it is available.',
  },
  s2Title: { id: 'hero.s2Title', defaultMessage: 'Find a vehicle for your market' },
  s2Support: {
    id: 'hero.s2Support',
    defaultMessage: 'For dealers, businesses and private buyers. Not listed? Ask us to find it.',
  },
  s3Title: { id: 'hero.s3Title', defaultMessage: 'From Japan to your port' },
  s3Support: {
    id: 'hero.s3Support',
    defaultMessage:
      '{port, select, none {Ask about shipping to your port. Costs are confirmed in your quote.} other {Ask about shipping to {port}. Costs are confirmed in your quote.}}',
  },
  browse: { id: 'hero.browse', defaultMessage: 'Browse stock' },
  requestQuote: { id: 'hero.requestQuote', defaultMessage: 'Request a quote' },
  exploreStock: { id: 'hero.exploreStock', defaultMessage: 'Explore stock' },
  getQuote: { id: 'hero.getQuote', defaultMessage: 'Get a quote' },
  cantFind: { id: 'hero.cantFind', defaultMessage: "Can't find your car? Let us find it for you" },
  play: { id: 'hero.play', defaultMessage: 'Play slideshow' },
  pause: { id: 'hero.pause', defaultMessage: 'Pause slideshow' },
  previous: { id: 'hero.previous', defaultMessage: 'Previous slide' },
  next: { id: 'hero.next', defaultMessage: 'Next slide' },
  slide: { id: 'hero.slide', defaultMessage: 'Slide {n, number} of {total, number}' },
  photoNote: { id: 'hero.photoNote', defaultMessage: 'Illustrative photo, not a CarChief route' },
  vehiclesNote: { id: 'hero.vehiclesNote', defaultMessage: 'Illustrative image, not actual stock' },
});

export const collectionMessages = defineMessages<{
  latestTitle: None;
  latestDescription: None;
  premiumTitle: None;
  premiumDescription: None;
  recommendedTitle: None;
  recommendedDescription: None;
  viewAll: None;
  errorTitle: None;
  errorDescription: None;
  retry: None;
  retrying: None;
  emptyTitle: None;
  emptyDescription: None;
  browseAll: None;
  pricesFor: { port: string };
  showMore: { count: number };
}>({
  latestTitle: { id: 'collection.latestTitle', defaultMessage: 'Latest arrivals' },
  showMore: {
    id: 'collection.showMore',
    defaultMessage: '{count, plural, one {Show # more vehicle} other {Show # more vehicles}}',
  },
  latestDescription: {
    id: 'collection.latestDescription',
    defaultMessage: 'Recently listed vehicles. Sample listings for this demonstration.',
  },
  premiumTitle: { id: 'collection.premiumTitle', defaultMessage: 'Premium Collection' },
  premiumDescription: {
    id: 'collection.premiumDescription',
    defaultMessage: 'Selected higher-grade vehicles.',
  },
  recommendedTitle: { id: 'collection.recommendedTitle', defaultMessage: 'Recommended vehicles' },
  recommendedDescription: {
    id: 'collection.recommendedDescription',
    defaultMessage: 'Curated picks. Shown when personal recommendations are not available.',
  },
  viewAll: { id: 'collection.viewAll', defaultMessage: 'View all stock' },
  errorTitle: { id: 'collection.errorTitle', defaultMessage: 'We could not load these vehicles' },
  errorDescription: {
    id: 'collection.errorDescription',
    defaultMessage: 'Your search and destination are kept. Try again in a moment.',
  },
  retry: { id: 'collection.retry', defaultMessage: 'Try again' },
  retrying: { id: 'collection.retrying', defaultMessage: 'Loading' },
  emptyTitle: { id: 'collection.emptyTitle', defaultMessage: 'No vehicles here right now' },
  emptyDescription: {
    id: 'collection.emptyDescription',
    defaultMessage: 'New stock is added as it arrives. You can browse everything, or ask us to find one.',
  },
  browseAll: { id: 'collection.browseAll', defaultMessage: 'Browse all stock' },
  pricesFor: {
    id: 'collection.pricesFor',
    defaultMessage:
      '{port, select, none {No destination chosen. Choose a port in the header to see shipping details.} other {Shipping details for {port}. Change your port in the header.}}',
  },
});

export const sectionMessages = defineMessages<{
  sourcingTitle: None;
  sourcingBody: None;
  sourcingAction: None;
  exploreTitle: None;
  exploreDescription: None;
  exploreTabs: None;
  byMake: None;
  byBody: None;
  byPrice: None;
  byDiscount: None;
  bySource: None;
  discountBand: { band: string };
  listed: { count: number };
  allMakes: None;
  underPrice: { amount: string };
  overPrice: { amount: string };
  howTitle: None;
  howGuide: None;
  how1Title: None;
  how1: None;
  how2Title: None;
  how2: None;
  how3Title: None;
  how3: None;
  how4Title: None;
  how4: None;
  how5Title: None;
  how5: None;
  shippingTitle: None;
  shippingGuide: None;
  shippingLegend: None;
  shippingHint: { port: string };
  shippingOrigin: None;
  shippingMapCaption: { port: string };
  shippingSelected: None;
  servicesTitle: None;
  serviceShipping: None;
  serviceShippingBody: None;
  serviceDocs: None;
  serviceDocsBody: None;
  serviceInsurance: None;
  serviceInsuranceBody: None;
  serviceClearance: None;
  serviceClearanceBody: None;
  whyTitle: None;
  whyPrice: None;
  why1Title: None;
  why1: None;
  why2Title: None;
  why2: None;
  why3Title: None;
  why3: None;
  why4Title: None;
  why4: None;
  why5Title: None;
  why5: None;
  aboutTitle: None;
  aboutStory: None;
  aboutFigures: None;
  aboutStories: None;
  aboutGuides: None;
}>({
  sourcingTitle: { id: 'sourcing.title', defaultMessage: "Can't find the car you're looking for?" },
  sourcingBody: {
    id: 'sourcing.body',
    defaultMessage: 'Tell us the make, model, year and budget, and we will look for it.',
  },
  sourcingAction: { id: 'sourcing.action', defaultMessage: 'Find a car for me' },
  exploreTitle: { id: 'explore.title', defaultMessage: 'Explore vehicles' },
  exploreDescription: {
    id: 'explore.description',
    defaultMessage: 'Start from what matters most to you. Counts come from the demonstration stock.',
  },
  exploreTabs: { id: 'explore.tabs', defaultMessage: 'Explore vehicles by' },
  byMake: { id: 'explore.byMake', defaultMessage: 'By make' },
  byBody: { id: 'explore.byBody', defaultMessage: 'By body type' },
  byPrice: { id: 'explore.byPrice', defaultMessage: 'By price' },
  byDiscount: { id: 'explore.byDiscount', defaultMessage: 'By discount' },
  bySource: { id: 'explore.bySource', defaultMessage: 'By source country' },
  discountBand: {
    id: 'explore.discountBand',
    defaultMessage:
      '{band, select, upTo5 {Up to 5% off} fiveTo10 {5 to 10% off} over10 {More than 10% off} other {Any reduced price}}',
  },
  listed: { id: 'explore.listed', defaultMessage: '{count, plural, =0 {None listed} other {# listed}}' },
  allMakes: { id: 'explore.allMakes', defaultMessage: 'All makes' },
  underPrice: { id: 'explore.underPrice', defaultMessage: 'Up to {amount}' },
  overPrice: { id: 'explore.overPrice', defaultMessage: '{amount} and above' },
  howTitle: { id: 'how.title', defaultMessage: 'How it works' },
  howGuide: { id: 'how.guide', defaultMessage: 'Read the full buying guide' },
  how1Title: { id: 'how.1title', defaultMessage: 'Find your vehicle' },
  how1: { id: 'how.1', defaultMessage: 'Search the stock, or ask us to source one.' },
  how2Title: { id: 'how.2title', defaultMessage: 'Request a quote' },
  how2: { id: 'how.2', defaultMessage: 'Tell us your port and get a quotation for it.' },
  how3Title: { id: 'how.3title', defaultMessage: 'Confirm your purchase' },
  how3: { id: 'how.3', defaultMessage: 'Review the quotation, then confirm and pay.' },
  how4Title: { id: 'how.4title', defaultMessage: 'Inspection and shipping' },
  how4: { id: 'how.4', defaultMessage: 'Inspection and export steps are agreed with you before shipping.' },
  how5Title: { id: 'how.5title', defaultMessage: 'Delivery to your port' },
  how5: { id: 'how.5', defaultMessage: 'Collect your vehicle at your port once it has arrived.' },
  shippingTitle: { id: 'shipping.title', defaultMessage: 'From Japan to your port' },
  shippingGuide: { id: 'shipping.guide', defaultMessage: 'Shipping guide' },
  shippingLegend: { id: 'shipping.legend', defaultMessage: 'Choose a port' },
  shippingHint: {
    id: 'shipping.hint',
    defaultMessage:
      '{port, select, none {Choose a port to see shipping information and request a quote.} other {Shipping information and quotes now use {port}.}}',
  },
  shippingOrigin: { id: 'shipping.origin', defaultMessage: 'Japan' },
  shippingMapCaption: {
    id: 'shipping.mapCaption',
    defaultMessage:
      'Schematic drawing of example routes, not a chart or a sailing schedule.{port, select, none {} other { The solid line shows the example route to {port}.}}',
  },
  shippingSelected: { id: 'shipping.selected', defaultMessage: 'Selected' },
  servicesTitle: { id: 'shipping.servicesTitle', defaultMessage: 'Shipping services' },
  serviceShipping: { id: 'shipping.serviceShipping', defaultMessage: 'Shipping' },
  serviceShippingBody: {
    id: 'shipping.serviceShippingBody',
    defaultMessage:
      'Ask about sailings from Japan to your port. Available options are set out in your quote.',
  },
  serviceDocs: { id: 'shipping.serviceDocs', defaultMessage: 'Documentation' },
  serviceDocsBody: {
    id: 'shipping.serviceDocsBody',
    defaultMessage: 'Ask which export documents come with your vehicle and when you can expect them.',
  },
  serviceInsurance: { id: 'shipping.serviceInsurance', defaultMessage: 'Insurance' },
  serviceInsuranceBody: {
    id: 'shipping.serviceInsuranceBody',
    defaultMessage: 'Ask whether marine insurance can be included in your quotation.',
  },
  serviceClearance: { id: 'shipping.serviceClearance', defaultMessage: 'Clearance guidance' },
  serviceClearanceBody: {
    id: 'shipping.serviceClearanceBody',
    defaultMessage:
      'Ask which documents your clearing agent may need. Duties and taxes are set by your destination country.',
  },
  whyTitle: { id: 'why.title', defaultMessage: 'Why choose CarChief' },
  whyPrice: { id: 'why.price', defaultMessage: 'What a price includes' },
  why1Title: { id: 'why.1title', defaultMessage: 'Auction verification' },
  why1: { id: 'why.1', defaultMessage: 'For auction vehicles, ask for the auction sheet with your quote.' },
  why2Title: { id: 'why.2title', defaultMessage: 'Inspection' },
  why2: {
    id: 'why.2',
    defaultMessage: 'Inspection details are listed with a vehicle when they are available.',
  },
  why3Title: { id: 'why.3title', defaultMessage: 'Payment information' },
  why3: { id: 'why.3', defaultMessage: 'Ask how payment works before you confirm a purchase.' },
  why4Title: { id: 'why.4title', defaultMessage: 'Export documentation' },
  why4: { id: 'why.4', defaultMessage: 'Ask which export documents apply to your vehicle and port.' },
  why5Title: { id: 'why.5title', defaultMessage: 'Buyer support' },
  why5: {
    id: 'why.5',
    defaultMessage: 'Questions about stock, quotes or shipping? Ask the team through Help.',
  },
  aboutTitle: { id: 'about.title', defaultMessage: 'About CarChief' },
  aboutStory: { id: 'about.story', defaultMessage: 'Our story' },
  aboutFigures: { id: 'about.figures', defaultMessage: 'Company figures' },
  aboutStories: { id: 'about.stories', defaultMessage: 'Customer stories' },
  aboutGuides: { id: 'about.guides', defaultMessage: 'Guides and FAQ' },
});

export const footerMessages = defineMessages<{
  title: None;
  company: None;
  marketplace: None;
  buying: None;
  hubs: None;
  stockJapan: None;
  ports: None;
  supportGroup: None;
  legal: None;
  terms: None;
  privacy: None;
  cookies: None;
  credits: None;
  story: None;
  demo: None;
  copyright: { year: string };
}>({
  title: { id: 'footer.title', defaultMessage: 'Site links' },
  company: { id: 'footer.company', defaultMessage: 'CarChief' },
  marketplace: { id: 'footer.marketplace', defaultMessage: 'Marketplace' },
  buying: { id: 'footer.buying', defaultMessage: 'Buying and shipping' },
  hubs: { id: 'footer.hubs', defaultMessage: 'Export hubs and ports' },
  stockJapan: { id: 'footer.stockJapan', defaultMessage: 'Stock in Japan' },
  ports: { id: 'footer.ports', defaultMessage: 'Destination ports' },
  supportGroup: { id: 'footer.support', defaultMessage: 'Support' },
  legal: { id: 'footer.legal', defaultMessage: 'Legal' },
  terms: { id: 'footer.terms', defaultMessage: 'Terms' },
  privacy: { id: 'footer.privacy', defaultMessage: 'Privacy' },
  cookies: { id: 'footer.cookies', defaultMessage: 'Cookies' },
  credits: { id: 'footer.credits', defaultMessage: 'Image credits' },
  story: { id: 'footer.story', defaultMessage: 'Company story' },
  demo: {
    id: 'footer.demo',
    defaultMessage: 'Interview demonstration. All listings, prices and counts are synthetic.',
  },
  copyright: { id: 'footer.copyright', defaultMessage: '© {year} CarChief demonstration' },
});

export const infoMessages = defineMessages<{
  notAvailable: None;
  backHome: None;
  browse: None;
  title: { slug: string };
  body: { slug: string };
}>({
  notAvailable: { id: 'info.notAvailable', defaultMessage: 'Not available in this demonstration' },
  backHome: { id: 'info.backHome', defaultMessage: 'Back to the home page' },
  browse: { id: 'info.browse', defaultMessage: 'Browse all stock' },
  title: {
    id: 'info.title',
    defaultMessage:
      '{slug, select, payments {Payments} about {About CarChief} story {Our story} figures {Company figures} stories {Customer stories} faq {FAQ} reviews {Reviews} contact {Contact} concierge {Concierge desk} assistant {Ask the assistant} whatsapp {Chat on WhatsApp} portal {Customer portal} signin {Sign in} register {Register} account {My account} terms {Terms} privacy {Privacy} cookies {Cookies} imageCredits {Image credits} other {Page}}',
  },
  body: {
    id: 'info.body',
    defaultMessage:
      '{slug, select, payments {Ask how payment works when you request a quote. Online payment is not available.} privacy {This demonstration does not store personal data. This browser tab keeps your saved and compared vehicles (as stock numbers), language, currency and destination until you close it. A request you have not sent is kept only while the page is open. Nothing is sent to a server.} privacyTestSystem {This browser tab keeps your saved and compared vehicles (as stock numbers), language, currency and destination until you close it. A request you have not sent is kept only while the page is open. Requests go to a test server. Use invented details.} cookies {This demonstration sets no cookies. Saved and compared vehicles, language, currency and destination use the session storage of this tab, which the browser clears when the tab closes.} signin {Sign in is not available. You can browse, compare and request quotes without an account.} register {Registration is not available. No account is created.} other {This page is not part of the demonstration yet.}}',
  },
});

/** Image credits page. */
export const imageCreditMessages = defineMessages<{
  intro: None;
  representative: None;
  listLabel: None;
  original: None;
  author: None;
  licence: None;
  changes: None;
  change: { change: string };
  notesTitle: None;
  licenceScope: None;
  noEndorsement: None;
  generated: None;
  drawings: None;
}>({
  intro: {
    id: 'credits.intro',
    defaultMessage:
      'The photographs come from Wikimedia Commons. Each one keeps the licence its author chose, and we list what we changed. Source and licence links open in a new tab.',
  },
  representative: {
    id: 'credits.representative',
    defaultMessage:
      'Vehicle photos show the same model as a listing, not the listed vehicle. The ship photo is an illustration. It does not show a CarChief shipment or route.',
  },
  listLabel: { id: 'credits.listLabel', defaultMessage: 'Photographs' },
  original: { id: 'credits.original', defaultMessage: 'Original' },
  author: { id: 'credits.author', defaultMessage: 'Author' },
  licence: { id: 'credits.licence', defaultMessage: 'Licence' },
  changes: { id: 'credits.changes', defaultMessage: 'Changes' },
  change: {
    id: 'credits.change',
    defaultMessage:
      '{change, select, cropped {cropped} extendedBackground {background extended above and below} softenedPrices {price sheets blurred} softenedSigns {signs blurred} softenedPlate {number plate blurred} softenedStickers {stickers blurred} softenedShipName {ship name and logo blurred} other {resized and compressed}}',
  },
  notesTitle: { id: 'credits.notesTitle', defaultMessage: 'About these licences' },
  licenceScope: {
    id: 'credits.licenceScope',
    defaultMessage:
      'These licences cover the photographs only, not this website or its code. Our edited versions of the CC BY-SA photographs are shared under the same licence, CC BY-SA 4.0.',
  },
  noEndorsement: {
    id: 'credits.noEndorsement',
    defaultMessage:
      'The photographers, vehicle makers, dealers and shipping companies have no link with this demonstration and do not endorse it.',
  },
  generated: {
    id: 'credits.generated',
    defaultMessage:
      'The pictures on the first two hero slides were made with AI (Figma Make) for this demonstration. They show no real vehicle, place or CarChief stock.',
  },
  drawings: {
    id: 'credits.drawings',
    defaultMessage:
      'The line drawings that replace a hero picture when it cannot load, and the shipping route map, were made for this demonstration.',
  },
});

/** Quotation and sourcing pages. */
export const requestPageMessages = defineMessages<{
  quoteTitle: None;
  /** The browser tab of a quote for a known vehicle. */
  quoteTitleVehicle: { stockId: string };
  quoteIntroVehicle: None;
  quoteIntroGeneral: None;
  sourcingTitle: None;
  sourcingIntro: None;
}>({
  quoteTitle: { id: 'requestPage.quoteTitle', defaultMessage: 'Request a quote' },
  quoteTitleVehicle: { id: 'requestPage.quoteTitleVehicle', defaultMessage: 'Request a quote, {stockId}' },
  quoteIntroVehicle: {
    id: 'requestPage.quoteIntroVehicle',
    defaultMessage: 'Ask for a full price for this vehicle, including delivery to your port.',
  },
  quoteIntroGeneral: {
    id: 'requestPage.quoteIntroGeneral',
    defaultMessage: 'Tell us what you need and where it should go. You do not need a stock ID.',
  },
  sourcingTitle: { id: 'requestPage.sourcingTitle', defaultMessage: 'Find a car for me' },
  sourcingIntro: {
    id: 'requestPage.sourcingIntro',
    defaultMessage:
      "Can't find the right car in stock? Describe it, and the CarChief team would search auctions and dealers for you.",
  },
});
