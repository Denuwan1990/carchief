import { defineMessages, type NoMessageValues } from 'react-intl';

type None = NoMessageValues;

/** Messages for the search panel, More Filters and the results section. */
export const searchMessages = defineMessages<{
  form: None;
  keyword: None;
  keywordPlaceholder: { example: string };
  keywordEmpty: None;
  keywordToggle: None;
  stockIdSuggestion: None;
  modelSuggestion: None;
  make: None;
  anyMake: None;
  model: None;
  anyModel: None;
  chooseMakeFirst: None;
  year: None;
  price: { currency: string };
  from: None;
  to: None;
  min: None;
  max: None;
  any: None;
  submit: None;
  moreFilters: None;
  moreFiltersCount: { count: number };
  reset: None;
  resetDone: None;
  yearInverted: None;
  priceInverted: None;
  newToImporting: None;
  howImporting: None;
  priceIncludes: None;
  shippingTo: { port: string };
  drawerTitle: None;
  bodyType: None;
  anyBodyType: None;
  cancel: None;
  close: None;
  bodyTypeValue: { bodyType: string };
}>({
  form: { id: 'search.form', defaultMessage: 'Search vehicles' },
  keyword: { id: 'search.keyword', defaultMessage: 'Stock ID, make or model' },
  keywordPlaceholder: { id: 'search.keywordPlaceholder', defaultMessage: 'For example {example}' },
  keywordEmpty: {
    id: 'search.keywordEmpty',
    defaultMessage: 'No suggestions. Search for the text you typed.',
  },
  keywordToggle: { id: 'search.keywordToggle', defaultMessage: 'Show suggestions' },
  stockIdSuggestion: { id: 'search.stockIdSuggestion', defaultMessage: 'Stock ID' },
  modelSuggestion: { id: 'search.modelSuggestion', defaultMessage: 'Make and model' },
  make: { id: 'search.make', defaultMessage: 'Make' },
  anyMake: { id: 'search.anyMake', defaultMessage: 'Any make' },
  model: { id: 'search.model', defaultMessage: 'Model' },
  anyModel: { id: 'search.anyModel', defaultMessage: 'Any model' },
  chooseMakeFirst: { id: 'search.chooseMakeFirst', defaultMessage: 'Choose a make first' },
  year: { id: 'search.year', defaultMessage: 'Year' },
  price: { id: 'search.price', defaultMessage: 'Price ({currency})' },
  from: { id: 'search.from', defaultMessage: 'From' },
  to: { id: 'search.to', defaultMessage: 'To' },
  min: { id: 'search.min', defaultMessage: 'Min' },
  max: { id: 'search.max', defaultMessage: 'Max' },
  any: { id: 'search.any', defaultMessage: 'Any' },
  submit: { id: 'search.submit', defaultMessage: 'Search' },
  moreFilters: { id: 'search.moreFilters', defaultMessage: 'More filters' },
  moreFiltersCount: {
    id: 'search.moreFiltersCount',
    defaultMessage: 'More filters ({count, number})',
  },
  reset: { id: 'search.reset', defaultMessage: 'Reset' },
  resetDone: { id: 'search.resetDone', defaultMessage: 'Search fields cleared' },
  yearInverted: {
    id: 'search.yearInverted',
    defaultMessage: 'Choose a “to” year that is the same as or later than the “from” year.',
  },
  priceInverted: {
    id: 'search.priceInverted',
    defaultMessage: 'Choose a maximum price that is the same as or higher than the minimum.',
  },
  newToImporting: { id: 'search.newToImporting', defaultMessage: 'New to importing?' },
  howImporting: { id: 'search.howImporting', defaultMessage: 'How importing works' },
  priceIncludes: { id: 'search.priceIncludes', defaultMessage: 'What a price includes' },
  shippingTo: {
    id: 'search.shippingTo',
    defaultMessage: '{port, select, none {Shipping to your port} other {Shipping to {port}}}',
  },
  drawerTitle: { id: 'search.drawerTitle', defaultMessage: 'More filters' },
  bodyType: { id: 'search.bodyType', defaultMessage: 'Body type' },
  anyBodyType: { id: 'search.anyBodyType', defaultMessage: 'Any body type' },
  cancel: { id: 'search.cancel', defaultMessage: 'Cancel' },
  close: { id: 'search.close', defaultMessage: 'Close' },
  bodyTypeValue: {
    id: 'search.bodyTypeValue',
    defaultMessage:
      '{bodyType, select, hatchback {Hatchback} sedan {Sedan} wagon {Wagon} suv {SUV} mpv {MPV} van {Van} pickup {Pickup} coupe {Coupe} other {Other}}',
  },
});

export const resultsMessages = defineMessages<{
  title: None;
  /** The browser tab of a search that names no known vehicle. */
  pageTitle: None;
  pageTitleNamed: { subject: string };
  pageTitlePair: { first: string; second: string };
  allStock: None;
  count: { count: number };
  range: { from: number; to: number; total: number };
  pages: None;
  page: { page: number };
  previousPage: None;
  nextPage: None;
  loading: None;
  sample: None;
  exactMatch: { stockId: string };
  activeFilters: None;
  clearAll: None;
  removeFilter: { filter: string };
  chipKeyword: { value: string };
  chipMake: { value: string };
  chipModel: { value: string };
  chipBody: { value: string };
  chipYear: { value: string };
  chipPrice: { value: string };
  rangeBoth: { from: string; to: string };
  rangeFrom: { from: string };
  rangeTo: { to: string };
  sort: None;
  sortValue: { sort: string };
  editSearch: None;
  clearSearch: None;
  emptyTitle: None;
  emptyDescription: None;
  removeLast: None;
  findCar: None;
  errorTitle: None;
  errorDescription: None;
  retry: None;
  retrying: None;
  noticeTitle: None;
  noticeBody: { count: number };
  noticeDismiss: None;
}>({
  title: { id: 'results.title', defaultMessage: 'Search results' },
  pageTitle: { id: 'results.pageTitle', defaultMessage: 'Vehicle search' },
  pageTitleNamed: { id: 'results.pageTitleNamed', defaultMessage: '{subject}: vehicle search' },
  pageTitlePair: { id: 'results.pageTitlePair', defaultMessage: '{first}, {second}' },
  allStock: { id: 'results.allStock', defaultMessage: 'All stock' },
  range: {
    id: 'results.range',
    defaultMessage: 'Showing {from, number} to {to, number} of {total, number}',
  },
  pages: { id: 'results.pages', defaultMessage: 'Results pages' },
  page: { id: 'results.page', defaultMessage: 'Page {page, number}' },
  previousPage: { id: 'results.previousPage', defaultMessage: 'Previous page' },
  nextPage: { id: 'results.nextPage', defaultMessage: 'Next page' },
  count: {
    id: 'results.count',
    defaultMessage:
      '{count, plural, =0 {No vehicles match} one {# vehicle matches} two {# vehicles match} few {# vehicles match} many {# vehicles match} other {# vehicles match}}',
  },
  loading: { id: 'results.loading', defaultMessage: 'Searching vehicles…' },
  sample: { id: 'results.sample', defaultMessage: 'Demonstration stock.' },
  exactMatch: { id: 'results.exactMatch', defaultMessage: 'Exact stock ID match: {stockId}' },
  activeFilters: { id: 'results.activeFilters', defaultMessage: 'Applied filters' },
  clearAll: { id: 'results.clearAll', defaultMessage: 'Clear all filters' },
  removeFilter: { id: 'results.removeFilter', defaultMessage: 'Remove filter {filter}' },
  chipKeyword: { id: 'results.chipKeyword', defaultMessage: 'Keyword: {value}' },
  chipMake: { id: 'results.chipMake', defaultMessage: 'Make: {value}' },
  chipModel: { id: 'results.chipModel', defaultMessage: 'Model: {value}' },
  chipBody: { id: 'results.chipBody', defaultMessage: 'Body type: {value}' },
  chipYear: { id: 'results.chipYear', defaultMessage: 'Year: {value}' },
  chipPrice: { id: 'results.chipPrice', defaultMessage: 'Price: {value}' },
  rangeBoth: { id: 'results.rangeBoth', defaultMessage: '{from} to {to}' },
  rangeFrom: { id: 'results.rangeFrom', defaultMessage: 'from {from}' },
  rangeTo: { id: 'results.rangeTo', defaultMessage: 'up to {to}' },
  sort: { id: 'results.sort', defaultMessage: 'Sort by' },
  sortValue: {
    id: 'results.sortValue',
    defaultMessage:
      '{sort, select, recommended {Recommended} priceLowToHigh {Price: low to high} priceHighToLow {Price: high to low} newestYear {Newest year} lowestMileage {Lowest mileage} other {Recommended}}',
  },
  editSearch: { id: 'results.editSearch', defaultMessage: 'Edit search' },
  clearSearch: { id: 'results.clearSearch', defaultMessage: 'Clear search' },
  emptyTitle: { id: 'results.emptyTitle', defaultMessage: 'No vehicles match your search' },
  emptyDescription: {
    id: 'results.emptyDescription',
    defaultMessage:
      'Remove a filter or widen a range. If you cannot find the car you want, we can look for it.',
  },
  removeLast: { id: 'results.removeLast', defaultMessage: 'Remove the last filter' },
  findCar: { id: 'results.findCar', defaultMessage: 'Find a car for me' },
  errorTitle: { id: 'results.errorTitle', defaultMessage: 'We could not load the results' },
  errorDescription: {
    id: 'results.errorDescription',
    defaultMessage: 'Your search is kept. Try again in a moment.',
  },
  retry: { id: 'results.retry', defaultMessage: 'Try again' },
  retrying: { id: 'results.retrying', defaultMessage: 'Loading' },
  noticeTitle: { id: 'results.noticeTitle', defaultMessage: 'We adjusted your search link' },
  noticeBody: {
    id: 'results.noticeBody',
    defaultMessage:
      '{count, plural, one {One value in the link was not valid and was removed.} other {# values in the link were not valid and were removed.}} The results below use the rest of your search.',
  },
  noticeDismiss: { id: 'results.noticeDismiss', defaultMessage: 'Dismiss' },
});
