import { countDigits, toWesternDigits } from './digits';
import { cleanText, stripInvisible, textLength } from './text';

/** How the buyer would like a reply. */
export type ReplyChannel = 'email' | 'phone' | 'whatsapp';
export const replyChannels: readonly ReplyChannel[] = ['email', 'whatsapp', 'phone'];

/**
 * Contact details for a quotation or sourcing request. The contact country
 * (for the dialling code) is independent of the delivery destination.
 * Held only in the form while it is open: never stored or put in a URL.
 */
export interface ContactDetails {
  readonly name: string;
  readonly email: string;
  /** ISO country code of the phone number, or null when no number is given. */
  readonly contactCountryCode: string | null;
  readonly phone?: string | undefined;
  readonly replyBy: ReplyChannel;
}

export type ContactField = 'name' | 'email' | 'contactCountry' | 'phone';
export type ContactIssue = 'required' | 'tooLong' | 'emailFormat' | 'phoneCharacters' | 'phoneDigits';
export type ContactIssues = Partial<Record<ContactField, ContactIssue>>;

/**
 * The most characters each text may have, counted by `textLength` after
 * cleaning. The API contract uses the same numbers, and a server must enforce
 * them again. 254 is the longest usable email address (RFC 3696, erratum 1690).
 */
export const contactLimits = { name: 100, email: 254, phone: 32, message: 2000 } as const;

/** Each dot can match in one way only, so the time stays short for any text. International addresses pass. */
const emailPattern = /^[^\s@<>,;:]+@[^\s@<>,;:.]+(?:\.[^\s@<>,;:.]+)+$/;
/** The number itself, then an optional extension: ext, extension, extn, poste, x or #. */
const phonePattern = /^([+\d\s()./\u2010-\u2015-]+?)(?:\s*(?:ext(?:ension|n)?|poste|x|#)[.:]?\s*\d{1,6})?$/i;
/** The minus sign and the long vowel mark, which Japanese keyboards type for a dash. */
const dashLikes = /[\u2212\u30FC]/g;
const minPhoneDigits = 6;
/** ITU-T E.164 allows at most 15 digits including the country code. */
const maxPhoneDigits = 15;

const cleanPhone = (phone: string) =>
  toWesternDigits(stripInvisible(phone).normalize('NFKC').replace(dashLikes, '-')).trim();

/** The contact details as they are checked and sent. The form keeps what was typed. */
export function cleanContact(contact: ContactDetails): ContactDetails {
  return {
    ...contact,
    name: cleanText(contact.name),
    email: stripInvisible(contact.email),
    phone: contact.phone === undefined ? undefined : cleanPhone(contact.phone),
  };
}

function emailIssue(email: string): ContactIssue | null {
  if (email === '') return 'required';
  if (textLength(email) > contactLimits.email) return 'tooLong';
  return emailPattern.test(email) ? null : 'emailFormat';
}

function phoneIssue(phone: string): ContactIssue | null {
  if (textLength(phone) > contactLimits.phone) return 'tooLong';
  const number = phonePattern.exec(phone)?.[1];
  if (number === undefined) return 'phoneCharacters';
  const digits = countDigits(number);
  return digits < minPhoneDigits || digits > maxPhoneDigits ? 'phoneDigits' : null;
}

/** Field issues in a fixed order. A phone number is required only for a phone or WhatsApp reply. */
export function validateContact(contact: ContactDetails): ContactIssues {
  const { name, email, phone = '', contactCountryCode, replyBy } = cleanContact(contact);
  const issues: ContactIssues = {};
  if (name === '') issues.name = 'required';
  else if (textLength(name) > contactLimits.name) issues.name = 'tooLong';
  const badEmail = emailIssue(email);
  if (badEmail) issues.email = badEmail;

  const needsPhone = replyBy !== 'email';
  if ((needsPhone || phone !== '') && contactCountryCode === null) issues.contactCountry = 'required';
  if (phone === '') {
    if (needsPhone) issues.phone = 'required';
  } else {
    const badPhone = phoneIssue(phone);
    if (badPhone) issues.phone = badPhone;
  }
  return issues;
}

/** The issue of a message to CarChief, or null. */
export function messageIssue(message: string, isRequired: boolean): 'required' | 'tooLong' | null {
  const text = cleanText(message);
  if (text === '') return isRequired ? 'required' : null;
  return textLength(text) > contactLimits.message ? 'tooLong' : null;
}
