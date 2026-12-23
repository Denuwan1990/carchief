import { describe, expect, it } from 'vitest';

import type { StockId } from '@/domain';
import { describeRequestService } from '@/test/requestServiceContract';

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
    ['a name above its limit', { ...quote, contact: { ...quote.contact, name: 'a'.repeat(101) } }],
    ['a message above its limit', { ...quote, message: 'a'.repeat(2001) }],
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

describe('SimulatedSourcingService', () => {
  it('returns a simulated sourcing confirmation', async () => {
    await expect(new SimulatedSourcingService().submit(request)).resolves.toEqual({
      reference: 'DEMO-S-0001',
      isSimulated: true,
    });
  });

  it.each<[string, SourcingRequest]>([
    ['a name above its limit', { ...request, contact: { ...request.contact, name: 'a'.repeat(101) } }],
    ['a message above its limit', { ...request, message: 'a'.repeat(2001) }],
    ...[0, 10_000_001, Number.POSITIVE_INFINITY].map((to): [string, SourcingRequest] => [
      `a budget of ${String(to)}`,
      { ...request, wishes: { ...request.wishes, budgetUsd: { from: null, to } } },
    ]),
  ])('rejects %s as an invalid request', async (_name, invalid) => {
    await expect(new SimulatedSourcingService().submit(invalid)).rejects.toMatchObject({
      code: 'invalidRequest',
    });
  });

  it('rejects an inverted year or budget range', async () => {
    const inverted = { ...request, wishes: { ...request.wishes, year: { from: 2023, to: 2019 } } };
    await expect(new SimulatedSourcingService().submit(inverted)).rejects.toMatchObject({
      code: 'invalidRequest',
    });
  });
});

describeRequestService({
  name: 'SimulatedQuoteService',
  create: () => new SimulatedQuoteService(),
  request: quote,
  otherRequest: { ...quote, message: 'Another colour, please.' },
});

describeRequestService({
  name: 'SimulatedSourcingService',
  create: () => new SimulatedSourcingService(),
  request,
  otherRequest: { ...request, wishes: { bodyType: 'van' } },
});

describe('a failed attempt', () => {
  it('does not use up its key', async () => {
    const service = new SimulatedQuoteService({ simulation: { failures: 1 } });
    await expect(service.submit(quote, undefined, 'key')).rejects.toMatchObject({ code: 'unavailable' });
    await expect(service.submit(quote, undefined, 'key')).resolves.toMatchObject({
      reference: 'DEMO-Q-0001',
    });
  });
});
