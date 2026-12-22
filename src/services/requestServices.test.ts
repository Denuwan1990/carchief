import { describe, expect, it } from 'vitest';

import type { StockId } from '@/domain';

import { SimulatedQuoteService, type QuoteRequest } from './QuoteService';
import { SimulatedSourcingService, type SourcingRequest } from './SourcingService';

const quote: QuoteRequest = {
  stockId: 'STK165047' as StockId,
  destination: { countryCode: 'LK', portId: 'LKHBA' },
  contact: {
    name: 'Amaya Perera',
    email: 'amaya@example.com',
    contactCountryCode: 'LK',
    phone: '77 123 4567',
    replyBy: 'whatsapp',
  },
  message: 'Please include shipping to Hambantota.',
};

describe('SimulatedQuoteService', () => {
  it('returns a labelled simulated confirmation with a deterministic reference', async () => {
    const service = new SimulatedQuoteService();
    await expect(service.submit(quote)).resolves.toEqual({ reference: 'DEMO-Q-0001', isSimulated: true });
    await expect(service.submit(quote)).resolves.toEqual({ reference: 'DEMO-Q-0002', isSimulated: true });
  });

  it.each<[string, QuoteRequest]>([
    ['a blank name', { ...quote, contact: { ...quote.contact, name: '  ' } }],
    ['an email without @', { ...quote, contact: { ...quote.contact, email: 'amaya.example.com' } }],
    ['no destination country', { ...quote, destination: { countryCode: '', portId: null } }],
    ['no port', { ...quote, destination: { countryCode: 'LK', portId: null } }],
    ['a WhatsApp reply without a number', { ...quote, contact: { ...quote.contact, phone: '' } }],
    ['a general quote without a message', { ...quote, stockId: null, message: '  ' }],
  ])('rejects %s as an invalid request', async (_name, request) => {
    await expect(new SimulatedQuoteService().submit(request)).rejects.toMatchObject({
      code: 'invalidRequest',
    });
  });

  it('simulates a failed send and keeps the reference sequence for the retry', async () => {
    const service = new SimulatedQuoteService({ simulation: { failures: 1 } });
    await expect(service.submit(quote)).rejects.toMatchObject({ code: 'unavailable' });
    await expect(service.submit(quote)).resolves.toMatchObject({ reference: 'DEMO-Q-0001' });
  });

  it('honours cancellation', async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(new SimulatedQuoteService().submit(quote, controller.signal)).rejects.toMatchObject({
      name: 'AbortError',
    });
  });
});

describe('SimulatedSourcingService', () => {
  const request: SourcingRequest = {
    wishes: { bodyType: 'suv', year: { from: 2019, to: 2023 }, budgetUsd: { from: null, to: 30000 } },
    destination: { countryCode: 'KE', portId: 'KEMBA' },
    contact: {
      name: 'Wanjiru Kamau',
      email: 'wanjiru@example.com',
      contactCountryCode: null,
      replyBy: 'email',
    },
  };

  it('returns a simulated sourcing confirmation', async () => {
    await expect(new SimulatedSourcingService().submit(request)).resolves.toEqual({
      reference: 'DEMO-S-0001',
      isSimulated: true,
    });
  });

  it('rejects an inverted year or budget range', async () => {
    const inverted = { ...request, wishes: { ...request.wishes, year: { from: 2023, to: 2019 } } };
    await expect(new SimulatedSourcingService().submit(inverted)).rejects.toMatchObject({
      code: 'invalidRequest',
    });
  });
});
