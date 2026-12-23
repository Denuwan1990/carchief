import { describe, expect, it } from 'vitest';

import type { StockId } from '@/domain';

import type { QuoteRequest } from '../QuoteService';
import type { SourcingRequest } from '../SourcingService';
import { toQuoteBody, toSourcingBody } from './requestBodies';

const contact = {
  name: 'Example Buyer',
  email: 'buyer@example.com',
  contactCountryCode: null,
  replyBy: 'email',
} as const;
const quote: QuoteRequest = {
  stockId: 'STK165047' as StockId,
  destination: { countryCode: 'LK', portId: 'LKHBA' },
  contact: { ...contact, contactCountryCode: 'LK', phone: '70 000 0000', replyBy: 'whatsapp' },
  message: 'Please include shipping.',
};
const sourcing: SourcingRequest = { wishes: {}, destination: { countryCode: 'KE', portId: null }, contact };

/** What is really sent: JSON leaves out undefined, and a null must never appear. */
const sent = (body: unknown) => JSON.parse(JSON.stringify(body)) as unknown;

describe('toQuoteBody', () => {
  it('sends a complete request with the names of the contract', () => {
    expect(sent(toQuoteBody(quote))).toEqual({
      stockId: 'STK165047',
      destination: { countryCode: 'LK', portId: 'LKHBA' },
      contact: {
        name: 'Example Buyer',
        email: 'buyer@example.com',
        contactCountryCode: 'LK',
        phone: '70 000 0000',
        replyBy: 'whatsapp',
      },
      message: 'Please include shipping.',
    });
  });

  it('leaves out the stock ID of a general quote, and everything that is empty', () => {
    const body = sent(
      toQuoteBody({ ...quote, stockId: null, contact: { ...contact, phone: ' ' }, message: ' \n' }),
    );
    expect(body).toEqual({
      destination: { countryCode: 'LK', portId: 'LKHBA' },
      contact: { name: 'Example Buyer', email: 'buyer@example.com', replyBy: 'email' },
    });
  });

  it('leaves out the country of a phone number that is not given', () => {
    const body = sent(
      toQuoteBody({ ...quote, contact: { ...contact, contactCountryCode: 'LK', phone: '' } }),
    );
    expect(body).toMatchObject({
      contact: { name: 'Example Buyer', email: 'buyer@example.com', replyBy: 'email' },
    });
    expect(JSON.stringify(body)).not.toContain('contactCountryCode');
  });

  it('sends the cleaned text that the form checked', () => {
    const body = toQuoteBody({
      ...quote,
      contact: { ...quote.contact, name: '  Example\u0007 Buyer ', phone: '٧٠ ٠٠٠ ٠٠٠٠' },
      message: ' Hello\u202E ',
    });
    expect(body).toMatchObject({
      contact: { name: 'Example Buyer', phone: '70 000 0000' },
      message: 'Hello',
    });
  });
});

describe('toSourcingBody', () => {
  it('sends only the country when there is nothing else, and no port', () => {
    expect(sent(toSourcingBody(sourcing))).toEqual({
      wishes: {},
      destination: { countryCode: 'KE' },
      contact: { name: 'Example Buyer', email: 'buyer@example.com', replyBy: 'email' },
    });
  });

  it('sends the one end of a range that is given', () => {
    const wishes = {
      make: ' Toyota ',
      model: '',
      year: { from: 2019, to: null },
      budgetUsd: { from: null, to: 30000 },
    };
    expect(sent(toSourcingBody({ ...sourcing, wishes }))).toMatchObject({
      wishes: { make: 'Toyota', yearFrom: 2019, budgetMaxUsd: 30000 },
    });
    expect(
      Object.keys((sent(toSourcingBody({ ...sourcing, wishes })) as { wishes: object }).wishes),
    ).toHaveLength(3);
  });
});
