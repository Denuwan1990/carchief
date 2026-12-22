import { describe, expect, it } from 'vitest';

import { cleanContact, contactLimits, messageIssue, validateContact, type ContactDetails } from './contact';

const valid: ContactDetails = {
  name: 'Amaya Perera',
  email: 'amaya@example.com',
  contactCountryCode: null,
  replyBy: 'email',
};

describe('validateContact', () => {
  it('accepts a name and email when the reply is by email', () => {
    expect(validateContact(valid)).toEqual({});
  });

  it('requires a name and an email address', () => {
    expect(validateContact({ ...valid, name: '  ', email: '' })).toEqual({
      name: 'required',
      email: 'required',
    });
  });

  it.each(['amaya.example.com', 'amaya@example', 'amaya @example.com'])('rejects the email %s', (email) => {
    expect(validateContact({ ...valid, email })).toEqual({ email: 'emailFormat' });
  });

  it('requires a country and number when the reply is by phone or WhatsApp', () => {
    expect(validateContact({ ...valid, replyBy: 'whatsapp' })).toEqual({
      contactCountry: 'required',
      phone: 'required',
    });
  });

  it('counts only digits in a phone number (6 to 15)', () => {
    const phone = { ...valid, replyBy: 'phone' as const, contactCountryCode: 'LK' };
    expect(validateContact({ ...phone, phone: '77 12' })).toEqual({ phone: 'phoneDigits' });
    expect(validateContact({ ...phone, phone: '77 123 4567' })).toEqual({});
    expect(validateContact({ ...phone, phone: '1234567890123456' })).toEqual({ phone: 'phoneDigits' });
  });

  it('accepts a phone number typed with Arabic or other local digits', () => {
    for (const phone of ['٠٧٧١٢٣٤٥٦٧', '۰۷۷۱۲۳۴۵۶۷', '০৭৭১২৩৪৫৬৭']) {
      expect(validateContact({ ...valid, contactCountryCode: 'AE', phone })).toEqual({});
    }
  });

  it('checks an optional phone number when one is given with an email reply', () => {
    expect(validateContact({ ...valid, phone: '12' })).toEqual({
      contactCountry: 'required',
      phone: 'phoneDigits',
    });
  });
});

const phoneIssue = (phone: string) => validateContact({ ...valid, contactCountryCode: 'LK', phone }).phone;

describe('phone numbers', () => {
  it.each([
    '77 123 4567',
    '+94 77 123 4567',
    '(+94) 77 123 4567',
    '0094 77 123 4567',
    '(011) 234-5678',
    '011.234.5678',
    '030/1234567',
    '77\u2011123\u20114567',
    '77\u2013123\u20134567',
    '（03）1234－5678',
    '٠١٠ ١٢٣٤ ٥٦٧٨',
    '\u202A+94 77 123 4567\u202C',
    '77\u00A0123\u00A04567',
    '+94 11 234 5678 ext 12',
    '011 234 5678 #12',
    '090ー1234ー5678',
    '090\uFF701234\uFF705678',
    '090\u22121234\u22125678',
    '\u200B+94 77 123 4567\u2060',
    '77\u00AD123\u200C4567',
    '011 234 5678 extension 12',
    '011 234 5678 extn 12',
    '011 234 5678 Ext: 12',
    '01 23 45 67 89 poste 12',
    '011 234 5678 x12',
  ])('accepts %s', (phone) => {
    expect(phoneIssue(phone)).toBeUndefined();
  });

  it.each([
    ['12345abc<script>6', 'phoneCharacters'],
    ['call me 123456 maybe', 'phoneCharacters'],
    ['user123456@example.com', 'phoneCharacters'],
    ['ext 123456', 'phoneCharacters'],
    ['77 12', 'phoneDigits'],
    ['77 12 ext 123456', 'phoneDigits'],
    ['1234567890123456', 'phoneDigits'],
  ])('refuses %s', (phone, issue) => {
    expect(phoneIssue(phone)).toBe(issue);
  });
});

describe('email addresses', () => {
  const emailIssue = (email: string) => validateContact({ ...valid, email }).email;

  it.each([
    'user+tag@example.com',
    'user@bücher.example',
    'पता@उदाहरण.भारत',
    "o'brien@example.co.uk",
    ' amaya@example.com ',
  ])('accepts %s', (email) => {
    expect(emailIssue(email)).toBeUndefined();
  });

  it.each(['a@b..c', 'a@.b.c', '<a@b.co>', 'a@b.co.', 'a@b.co,', 'a@b.co;', 'mailto:a@b.co'])(
    'refuses %s',
    (email) => {
      expect(emailIssue(email)).toBe('emailFormat');
    },
  );
});

describe('limits', () => {
  const phone = { ...valid, contactCountryCode: 'LK' };

  it('has one limit for each field', () => {
    expect(contactLimits).toEqual({ name: 100, email: 254, phone: 32, message: 2000 });
  });

  it('accepts a value at its limit and refuses one character more', () => {
    const email = (length: number) => `${'a'.repeat(length - 5)}@b.co`;
    expect(validateContact({ ...valid, name: 'ම'.repeat(100), email: email(254) })).toEqual({});
    expect(validateContact({ ...valid, name: 'ම'.repeat(101), email: email(255) })).toEqual({
      name: 'tooLong',
      email: 'tooLong',
    });
    expect(validateContact({ ...phone, phone: `1${'-'.repeat(26)}23456` })).toEqual({});
    expect(validateContact({ ...phone, phone: `1${'-'.repeat(27)}23456` })).toEqual({ phone: 'tooLong' });
  });

  it('counts after cleaning, so hidden marks and spaces around a name cost nothing', () => {
    expect(validateContact({ ...valid, name: `  \u202A${'a'.repeat(100)}\u202C  ` })).toEqual({});
  });
});

describe('messageIssue', () => {
  it('asks for a message only when one is required', () => {
    expect(messageIssue(' \u202E ', true)).toBe('required');
    expect(messageIssue('', false)).toBeNull();
  });

  it('accepts 2,000 characters and refuses 2,001', () => {
    expect(messageIssue('👍'.repeat(2000), true)).toBeNull();
    expect(messageIssue('a'.repeat(2001), false)).toBe('tooLong');
  });
});

describe('cleanContact', () => {
  it('gives the values that are checked and sent', () => {
    expect(
      cleanContact({
        name: ' Amaya\u202E Perera ',
        email: '\u200Bamaya@example.com\u200F',
        contactCountryCode: 'AE',
        phone: '\u202A٠٧٧ー١٢٣\u2212٤٥٦٧\u202C',
        replyBy: 'phone',
      }),
    ).toEqual({
      name: 'Amaya Perera',
      email: 'amaya@example.com',
      contactCountryCode: 'AE',
      phone: '077-123-4567',
      replyBy: 'phone',
    });
  });
});
