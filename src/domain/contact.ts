import { countDigits } from './digits';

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
export type ContactIssue = 'required' | 'emailFormat' | 'phoneDigits';
export type ContactIssues = Partial<Record<ContactField, ContactIssue>>;

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const minPhoneDigits = 6;
/** ITU-T E.164 allows at most 15 digits including the country code. */
const maxPhoneDigits = 15;

/** Field issues in a fixed order. A phone number is required only for a phone or WhatsApp reply. */
export function validateContact(contact: ContactDetails): ContactIssues {
  const issues: ContactIssues = {};
  if (contact.name.trim() === '') issues.name = 'required';
  const email = contact.email.trim();
  if (email === '') issues.email = 'required';
  else if (!emailPattern.test(email)) issues.email = 'emailFormat';

  const phone = contact.phone?.trim() ?? '';
  const needsPhone = contact.replyBy !== 'email';
  if ((needsPhone || phone !== '') && contact.contactCountryCode === null) issues.contactCountry = 'required';
  if (phone === '') {
    if (needsPhone) issues.phone = 'required';
  } else {
    const digits = countDigits(phone);
    if (digits < minPhoneDigits || digits > maxPhoneDigits) issues.phone = 'phoneDigits';
  }
  return issues;
}
