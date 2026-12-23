import { describe, expect, it } from 'vitest';

import {
  bodyTypeOrder,
  budgetBounds,
  cleanContact,
  colourOrder,
  contactLimits,
  discountBands,
  fuelOrder,
  replyChannels,
  steeringOrder,
  transmissionOrder,
  validateContact,
  type ContactDetails,
  type StockId,
} from '@/domain';
import { collectionNames } from '@/data';
import {
  inventorySorts,
  keywordMaxLength,
  pageMax,
  priceBoundsUsd,
} from '@/features/inventory-search/searchCodec';
import {
  decodeBatch,
  decodeCollection,
  decodeConfirmation,
  decodeReferenceData,
  decodeSearchResult,
  decodeVehicle,
} from '@/services/http/decoders';
import { problemStatuses } from '@/services/http/problems';
import { toQuoteBody, toSourcingBody } from '@/services/http/requestBodies';

import { stockIdPattern } from '../../tools/mock-api/queries';
import { follow, operationFor, problemsOfNamed, resolve, type Json } from './contract';

const schema = (name: string) => follow(resolve(`#/components/schemas/${name}`));
const example = (name: string) => follow(resolve(`#/components/examples/${name}`)).value;
const parameter = (path: string, name: string) => {
  const parameters = (operationFor('get', path).definition.parameters as unknown[]).map(follow);
  return follow(parameters.find((candidate) => candidate.name === name)?.schema);
};
const sorted = (values: unknown) => [...(values as readonly string[])].sort();

describe('the contract and the domain', () => {
  it.each<[string, readonly string[]]>([
    ['BodyType', bodyTypeOrder],
    ['FuelType', fuelOrder],
    ['Transmission', transmissionOrder],
    ['VehicleColour', colourOrder],
    ['Steering', steeringOrder],
    ['DiscountBand', discountBands],
    ['VehicleSort', inventorySorts],
    ['ProblemType', Object.keys(problemStatuses)],
  ])('have the same values for %s', (name, values) => {
    expect(sorted(schema(name).enum)).toEqual(sorted(values));
  });

  it('have the same collections and reply channels', () => {
    expect(sorted(parameter('/collections/premium', 'name').enum)).toEqual(sorted(collectionNames));
    expect(sorted(follow(follow(schema('Contact').properties).replyBy).enum)).toEqual(sorted(replyChannels));
  });

  it('have the same limits', () => {
    const contact = follow(schema('Contact').properties);
    expect({
      name: follow(contact.name).maxLength,
      email: follow(contact.email).maxLength,
      phone: follow(contact.phone).maxLength,
      message: schema('Message').maxLength,
    }).toEqual(contactLimits);
    expect(parameter('/vehicles', 'q').maxLength).toBe(keywordMaxLength);
    expect(parameter('/vehicles', 'page').maximum).toBe(pageMax);
    expect(schema('PriceFilterUsd')).toMatchObject({
      minimum: priceBoundsUsd.min,
      maximum: priceBoundsUsd.max,
    });
    expect(schema('BudgetUsd')).toMatchObject({ minimum: budgetBounds(1).min, maximum: budgetBounds(1).max });
    expect(schema('StockId').pattern).toBe(stockIdPattern.source);
  });
});

describe('the contact rules', () => {
  const names = ['Example Buyer', '', ' ', 'ම'.repeat(100), 'a'.repeat(101)];
  const emails = [
    'buyer@example.com',
    'ආ@උදාහරණ.example',
    'buyer',
    'a@b',
    'a b@c.example',
    'a@b..example',
    '',
  ];
  const phones = [
    undefined,
    '',
    '70 000 0000',
    '+94 (70) 000-0000 ext. 12',
    '12345',
    '1'.repeat(16),
    'call me',
    '٧٠٠٠٠٠٠٠',
  ];
  const cases = names.flatMap((name) =>
    emails.flatMap((email) =>
      phones.flatMap((phone) =>
        ['LK', null].flatMap((contactCountryCode) =>
          replyChannels.map((replyBy): ContactDetails => ({
            name,
            email,
            phone,
            contactCountryCode,
            replyBy,
          })),
        ),
      ),
    ),
  );

  it('are the same in the form and in the contract, for every combination', () => {
    const destination = { countryCode: 'LK', portId: 'LKHBA' };
    const disagreements = cases.filter((contact) => {
      const body = toQuoteBody({ stockId: 'STK165047' as StockId, destination, contact });
      const isAccepted = problemsOfNamed('QuoteRequest', JSON.parse(JSON.stringify(body))).length === 0;
      return isAccepted !== (Object.keys(validateContact(contact)).length === 0);
    });
    expect(cases).toHaveLength(1680);
    expect(disagreements.map(cleanContact)).toEqual([]);
  });
});

describe('the bodies the application sends', () => {
  const contact = {
    name: 'Example Buyer',
    email: 'buyer@example.com',
    contactCountryCode: null,
    replyBy: 'email',
  } as const;
  const sent = (body: unknown) => JSON.parse(JSON.stringify(body)) as unknown;

  it('are valid for every kind of quote and sourcing request', () => {
    const destination = { countryCode: 'KE', portId: 'KEMBA' };
    const quotes = [
      toQuoteBody({ stockId: 'STK165047' as StockId, destination, contact }),
      toQuoteBody({ stockId: null, destination, contact, message: 'A small car.' }),
    ];
    const wishes = [
      {},
      { make: 'Toyota', model: 'Sienta', bodyType: 'mpv' as const },
      { year: { from: 2019, to: null }, budgetUsd: { from: null, to: 30000 } },
      { year: { from: 2019, to: 2023 }, budgetUsd: { from: 1, to: 10_000_000 } },
    ];
    for (const body of quotes) expect(problemsOfNamed('QuoteRequest', sent(body))).toEqual([]);
    for (const wish of wishes) {
      const body = toSourcingBody({
        wishes: wish,
        destination: { countryCode: 'KE', portId: null },
        contact,
      });
      expect(problemsOfNamed('SourcingRequest', sent(body))).toEqual([]);
    }
  });
});

describe('the decoders', () => {
  it('read every example of an answer', () => {
    expect(decodeSearchResult(example('SearchExact')).items).toHaveLength(1);
    expect(decodeSearchResult(example('SearchEmpty')).items).toHaveLength(0);
    expect(decodeBatch(example('BatchOneMissing'))).toMatchObject({ missing: ['CCD-999999'] });
    expect(decodeCollection({ items: [example('VehicleAvailable')] })).toHaveLength(1);
    expect(decodeReferenceData(example('ReferenceDataSmall')).catalogue.priceBands).toHaveLength(2);
    expect(decodeConfirmation(example('Confirmation'))).toEqual(example('Confirmation'));
  });

  it('keep every field of a vehicle, and say when the photograph shows the same model only', () => {
    const vehicle = example('VehicleAvailable') as Json;
    const { image, ...rest } = decodeVehicle(vehicle);
    expect({ ...rest, image: vehicle.image }).toEqual(vehicle);
    expect(image?.isActualVehicle).toBe(false);
    expect(image?.sources?.map(({ type }) => type)).toEqual(['image/avif', 'image/webp']);
    const actual = { ...vehicle, image: { ...follow(vehicle.image), isActualVehicle: true } };
    expect(problemsOfNamed('VehicleSummary', actual)).toEqual([]);
    expect(decodeVehicle(actual).image?.isActualVehicle).toBe(true);
  });

  it('need the same fields of a vehicle as the contract', () => {
    const vehicle = example('VehicleAvailable') as Json;
    const without = (field: string) =>
      Object.fromEntries(Object.entries(vehicle).filter(([key]) => key !== field));
    for (const field of Object.keys(vehicle)) {
      const isRequired = (schema('VehicleSummary').required as string[]).includes(field);
      expect(problemsOfNamed('VehicleSummary', without(field)).length > 0, field).toBe(isRequired);
      if (isRequired) expect(() => decodeVehicle(without(field)), field).toThrow();
      else expect(decodeVehicle(without(field)), field).not.toHaveProperty(field);
    }
  });

  it('read every value that an enumeration of the contract allows', () => {
    const vehicle = example('VehicleAvailable') as Json;
    const fields = {
      bodyType: 'BodyType',
      fuel: 'FuelType',
      transmission: 'Transmission',
      colour: 'VehicleColour',
      steering: 'Steering',
      availability: 'Availability',
    };
    for (const [field, name] of Object.entries(fields)) {
      for (const value of schema(name).enum as string[])
        expect(decodeVehicle({ ...vehicle, [field]: value })).toMatchObject({ [field]: value });
    }
    const prices = [
      { kind: 'known', amountUsd: 1 },
      { kind: 'discounted', amountUsd: 1, previousUsd: 2 },
      { kind: 'onRequest' },
      { kind: 'unknown' },
    ];
    for (const price of prices) {
      expect(problemsOfNamed('Price', price)).toEqual([]);
      expect(decodeVehicle({ ...vehicle, price }).price).toEqual(price);
    }
  });

  it('are narrower than the contract in one place: a stock ID has one of the two forms of the domain', () => {
    const vehicle = { ...(example('VehicleAvailable') as Json), stockId: 'ABC-12345' };
    expect(problemsOfNamed('VehicleSummary', vehicle)).toEqual([]);
    expect(() => decodeVehicle(vehicle)).toThrow('stockId');
  });
});
