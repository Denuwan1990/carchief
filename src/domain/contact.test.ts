import { describe, expect, it } from 'vitest';

import { validateContact, type ContactDetails } from './contact';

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
