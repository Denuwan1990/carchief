import { defineMessages, type NoMessageValues } from 'react-intl';

import type { BudgetIssue, ContactIssue, ReplyChannel } from '@/domain';

type None = NoMessageValues;

/** Quotation and sourcing requests. Translations live in src/i18n/messages. */
export const enquiryMessages = defineMessages<{
  required: None;
  problemTitle: None;
  destinationLegend: None;
  countryError: None;
  portError: None;
  contactLegend: None;
  name: None;
  email: None;
  replyBy: None;
  replyChannel: { channel: ReplyChannel };
  dialCode: None;
  dialCodeOption: { country: string; dialCode: string };
  dialCodePlaceholder: None;
  dialCodeToggle: None;
  dialCodeEmpty: None;
  phone: { channel: ReplyChannel };
  phoneOptional: None;
  contactIssue: { field: string; issue: ContactIssue; limit: number };
  messageTooLong: { limit: number };
  privacyNote: None;
  draftRestored: None;
  draftTried: None;
  draftClear: None;
  draftClearTitle: None;
  draftClearBody: None;
  draftKeep: None;
  draftDialogClose: None;
  draftCleared: None;
  sending: None;
  failedTitle: None;
  failedBody: None;
  tryAgain: None;
  unconfirmedTitle: None;
  unconfirmedBody: None;
  rateLimitedTitle: None;
  rateLimitedBody: None;
  vehicleGoneTitle: None;
  vehicleGoneBody: None;
  refusedBody: None;
  refusedField: None;
  refusedSummary: { field: string };
  vehicleFailedTitle: None;
  vehicleFailedBody: { stockId: string };
  demoBeforeSend: None;
  demoNote: None;
  testBeforeSend: None;
  testNote: None;
  demoReference: None;
  receivedTitle: None;
  reference: None;
  backToSearch: None;
}>({
  required: { id: 'enquiry.required', defaultMessage: 'required' },
  problemTitle: { id: 'enquiry.problemTitle', defaultMessage: 'There is a problem' },
  destinationLegend: { id: 'enquiry.destinationLegend', defaultMessage: 'Delivery destination' },
  countryError: { id: 'enquiry.countryError', defaultMessage: 'Choose a destination country' },
  portError: { id: 'enquiry.portError', defaultMessage: 'Choose a port of arrival' },
  contactLegend: { id: 'enquiry.contactLegend', defaultMessage: 'Your details' },
  name: { id: 'enquiry.name', defaultMessage: 'Full name' },
  email: { id: 'enquiry.email', defaultMessage: 'Email address' },
  replyBy: { id: 'enquiry.replyBy', defaultMessage: 'How should we reply?' },
  replyChannel: {
    id: 'enquiry.replyChannel',
    defaultMessage: '{channel, select, whatsapp {WhatsApp} phone {Phone call} other {Email}}',
  },
  dialCode: { id: 'enquiry.dialCode', defaultMessage: 'Phone country code' },
  dialCodeOption: { id: 'enquiry.dialCodeOption', defaultMessage: '{country} ({dialCode})' },
  dialCodePlaceholder: { id: 'enquiry.dialCodePlaceholder', defaultMessage: 'Country or code' },
  dialCodeToggle: { id: 'enquiry.dialCodeToggle', defaultMessage: 'Show countries' },
  dialCodeEmpty: { id: 'enquiry.dialCodeEmpty', defaultMessage: 'No country or code matches' },
  phone: {
    id: 'enquiry.phone',
    defaultMessage: '{channel, select, whatsapp {WhatsApp number} other {Phone number}}',
  },
  phoneOptional: { id: 'enquiry.phoneOptional', defaultMessage: 'Optional when we reply by email.' },
  contactIssue: {
    id: 'enquiry.contactIssue',
    defaultMessage:
      '{issue, select, emailFormat {Enter an email address in the format name@example.com} phoneDigits {Enter a phone number with 6 to 15 digits} phoneCharacters {Use only numbers, spaces and + ( ) - . / in the phone number. Add an extension after #} tooLong {{field, select, name {Shorten your full name to {limit, number} characters or fewer} email {Shorten your email address to {limit, number} characters or fewer} other {Shorten your phone number to {limit, number} characters or fewer}}} other {{field, select, name {Enter your full name} email {Enter your email address} contactCountry {Choose the country for your phone number} phone {Enter your phone number} other {Complete this field}}}}',
  },
  messageTooLong: {
    id: 'enquiry.messageTooLong',
    defaultMessage: 'Shorten your message to {limit, number} characters or fewer',
  },
  privacyNote: {
    id: 'enquiry.privacyNote',
    defaultMessage:
      'This draft is kept only while the page is open, so you can look around and come back. Sending, reloading or closing the tab removes it. On a shared device, close this tab when you finish.',
  },
  draftTried: {
    id: 'enquiry.draftTried',
    defaultMessage:
      'You tried to send this request earlier in this visit. If you send it again without changes, we will not receive it twice.',
  },
  draftRestored: {
    id: 'enquiry.draftRestored',
    defaultMessage: 'This is your unsent draft from earlier in this visit.',
  },
  draftClear: { id: 'enquiry.draftClear', defaultMessage: 'Clear draft' },
  draftClearTitle: { id: 'enquiry.draftClearTitle', defaultMessage: 'Clear this draft?' },
  draftClearBody: {
    id: 'enquiry.draftClearBody',
    defaultMessage: 'This removes what you typed in this form. It cannot be undone.',
  },
  draftKeep: { id: 'enquiry.draftKeep', defaultMessage: 'Keep draft' },
  draftDialogClose: { id: 'enquiry.draftDialogClose', defaultMessage: 'Close' },
  draftCleared: { id: 'enquiry.draftCleared', defaultMessage: 'Draft cleared.' },
  sending: { id: 'enquiry.sending', defaultMessage: 'Sending' },
  failedTitle: { id: 'enquiry.failedTitle', defaultMessage: 'Your request was not sent' },
  failedBody: {
    id: 'enquiry.failedBody',
    defaultMessage: 'Your details are still in the form. Try again, or come back later.',
  },
  tryAgain: { id: 'enquiry.tryAgain', defaultMessage: 'Try again' },
  unconfirmedTitle: {
    id: 'enquiry.unconfirmedTitle',
    defaultMessage: 'We could not confirm that your request arrived',
  },
  unconfirmedBody: {
    id: 'enquiry.unconfirmedBody',
    defaultMessage: 'It may have arrived. If you try again without changes, we will not receive it twice.',
  },
  rateLimitedTitle: { id: 'enquiry.rateLimitedTitle', defaultMessage: 'Too many requests' },
  rateLimitedBody: { id: 'enquiry.rateLimitedBody', defaultMessage: 'Wait a little, then try again.' },
  vehicleGoneTitle: {
    id: 'enquiry.vehicleGoneTitle',
    defaultMessage: 'This vehicle is no longer available',
  },
  vehicleGoneBody: {
    id: 'enquiry.vehicleGoneBody',
    defaultMessage: 'Your request was not sent. You can look for a similar car or ask for a general quote.',
  },
  refusedBody: {
    id: 'enquiry.refusedBody',
    defaultMessage: 'Some details were not accepted. Check the form.',
  },
  refusedField: { id: 'enquiry.refusedField', defaultMessage: 'Check this field.' },
  refusedSummary: { id: 'enquiry.refusedSummary', defaultMessage: '{field}: check this field' },
  vehicleFailedTitle: {
    id: 'enquiry.vehicleFailedTitle',
    defaultMessage: 'We could not load this vehicle',
  },
  vehicleFailedBody: {
    id: 'enquiry.vehicleFailedBody',
    defaultMessage: 'Try again to see stock ID {stockId}, or ask for a general quote below.',
  },
  demoBeforeSend: {
    id: 'enquiry.demoBeforeSend',
    defaultMessage: 'This is a demonstration. No request will be sent.',
  },
  demoNote: {
    id: 'enquiry.demoNote',
    defaultMessage: 'Demonstration only: nothing was sent to CarChief and your details were not stored.',
  },
  testBeforeSend: {
    id: 'enquiry.testBeforeSend',
    defaultMessage: 'This demonstration sends your request to a test server. Use invented details.',
  },
  testNote: {
    id: 'enquiry.testNote',
    defaultMessage: 'Demonstration only: a test server received this request. CarChief did not.',
  },
  demoReference: { id: 'enquiry.demoReference', defaultMessage: 'Demonstration reference' },
  receivedTitle: { id: 'enquiry.receivedTitle', defaultMessage: 'We received your request' },
  reference: { id: 'enquiry.reference', defaultMessage: 'Reference' },
  backToSearch: { id: 'enquiry.backToSearch', defaultMessage: 'Back to all stock' },
});

export const quoteMessages = defineMessages<{
  vehicleRegion: None;
  messageOptional: None;
  generalMessage: None;
  generalMessageError: None;
  submit: None;
  notFound: { stockId: string };
  invalidStock: None;
  sentTitle: None;
  sentVehicle: { stockId: string; place: string };
  sentGeneral: { place: string };
  receivedVehicle: { stockId: string; place: string };
  receivedGeneral: { place: string };
  priceIncludes: None;
}>({
  vehicleRegion: { id: 'quote.vehicleRegion', defaultMessage: 'Vehicle' },
  messageOptional: { id: 'quote.messageOptional', defaultMessage: 'Message (optional)' },
  generalMessage: { id: 'quote.generalMessage', defaultMessage: 'What would you like a quote for?' },
  generalMessageError: {
    id: 'quote.generalMessageError',
    defaultMessage: 'Tell us what you would like a quote for',
  },
  submit: { id: 'quote.submit', defaultMessage: 'Send quote request' },
  notFound: {
    id: 'quote.notFound',
    defaultMessage: 'We could not find stock ID {stockId}. You can still ask for a general quote below.',
  },
  invalidStock: {
    id: 'quote.invalidStock',
    defaultMessage: 'The stock ID in this link is not valid. You can still ask for a general quote below.',
  },
  sentTitle: { id: 'quote.sentTitle', defaultMessage: 'Quote request complete (demonstration)' },
  sentVehicle: {
    id: 'quote.sentVehicle',
    defaultMessage:
      'In the live service, CarChief would reply about stock ID {stockId} with delivery to {place}.',
  },
  sentGeneral: {
    id: 'quote.sentGeneral',
    defaultMessage: 'In the live service, CarChief would reply to your request with delivery to {place}.',
  },
  receivedVehicle: {
    id: 'quote.receivedVehicle',
    defaultMessage: 'CarChief will reply about stock ID {stockId} with delivery to {place}.',
  },
  receivedGeneral: {
    id: 'quote.receivedGeneral',
    defaultMessage: 'CarChief will reply to your request with delivery to {place}.',
  },
  priceIncludes: { id: 'quote.priceIncludes', defaultMessage: 'What a price includes' },
});

export const sourcingMessages = defineMessages<{
  wishLegend: None;
  wishHint: None;
  make: None;
  model: None;
  bodyType: None;
  anyBodyType: None;
  bodyTypeValue: { bodyType: string };
  yearFrom: None;
  yearTo: None;
  budget: { currency: string };
  rangeIssue: { issue: string; min: number; max: number };
  budgetIssue: { issue: BudgetIssue; min: string; max: string };
  destinationHint: None;
  message: None;
  submit: None;
  sentTitle: None;
  sentBody: { wish: string; place: string };
  receivedBody: { wish: string; place: string };
  anyVehicle: None;
}>({
  wishLegend: { id: 'sourcing.wishLegend', defaultMessage: 'The car you want' },
  wishHint: {
    id: 'sourcing.wishHint',
    defaultMessage: 'Fill in what you know. Every field here is optional.',
  },
  make: { id: 'sourcing.make', defaultMessage: 'Make' },
  model: { id: 'sourcing.model', defaultMessage: 'Model' },
  bodyType: { id: 'sourcing.bodyType', defaultMessage: 'Body type' },
  anyBodyType: { id: 'sourcing.anyBodyType', defaultMessage: 'Any body type' },
  bodyTypeValue: {
    id: 'sourcing.bodyTypeValue',
    defaultMessage:
      '{bodyType, select, hatchback {Hatchback} sedan {Sedan} wagon {Wagon} suv {SUV} mpv {MPV} van {Van} pickup {Pickup} coupe {Coupe} other {Other}}',
  },
  yearFrom: { id: 'sourcing.yearFrom', defaultMessage: 'Year from' },
  yearTo: { id: 'sourcing.yearTo', defaultMessage: 'Year to' },
  budget: { id: 'sourcing.budget', defaultMessage: 'Maximum budget ({currency})' },
  rangeIssue: {
    id: 'sourcing.rangeIssue',
    defaultMessage:
      '{issue, select, inverted {Year to must be the same as or later than year from} notWholeNumber {Enter the year as four digits} other {Enter a year from {min, number, ::group-off} to {max, number, ::group-off}}}',
  },
  budgetIssue: {
    id: 'sourcing.budgetIssue',
    defaultMessage:
      '{issue, select, outOfRange {Enter a budget from {min} to {max}} other {Enter the budget as a whole number}}',
  },
  destinationHint: {
    id: 'sourcing.destinationHint',
    defaultMessage: 'A country is enough to start. Add a port if you already know it.',
  },
  message: { id: 'sourcing.message', defaultMessage: 'Anything else we should know? (optional)' },
  submit: { id: 'sourcing.submit', defaultMessage: 'Send sourcing request' },
  sentTitle: { id: 'sourcing.sentTitle', defaultMessage: 'Sourcing request complete (demonstration)' },
  sentBody: {
    id: 'sourcing.sentBody',
    defaultMessage: 'In the live service, CarChief would look for {wish} for delivery to {place}.',
  },
  receivedBody: {
    id: 'sourcing.receivedBody',
    defaultMessage: 'CarChief will look for {wish} for delivery to {place}.',
  },
  anyVehicle: { id: 'sourcing.anyVehicle', defaultMessage: 'a vehicle that matches your request' },
});
