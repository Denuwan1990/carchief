import {
  bodyTypeOrder,
  budgetBounds,
  cleanContact,
  cleanText,
  isPortCompatible,
  latestVehicleYear,
  messageIssue,
  replyChannels,
  validateContact,
  type ContactField,
  type ContactIssue,
  type Port,
} from '../../src/domain';
import { Refusal, type FieldCode, type FieldProblem } from './problems';
import { isStockIdForm, oldestYear } from './queries';

type Fields = Readonly<Record<string, unknown>>;

const escapePointer = (name: string) => name.replaceAll('~', '~0').replaceAll('/', '~1');

/**
 * Collects what is wrong with a body, so one answer names every field. A field
 * that is absent reads as undefined, and one that was refused as null.
 */
class BodyReader {
  readonly errors: FieldProblem[] = [];

  add(pointer: string, code: FieldCode): null {
    this.errors.push({ pointer, code });
    return null;
  }

  /** An object with no other fields than these. */
  object(value: unknown, pointer: string, names: readonly string[]): Fields | null {
    if (value === undefined) return this.add(pointer, 'required');
    if (typeof value !== 'object' || value === null || Array.isArray(value))
      return this.add(pointer, 'invalid_format');
    for (const name of Object.keys(value)) {
      if (names.includes(name)) continue;
      const unknown = `${pointer}/${escapePointer(name)}`;
      // The contract limits a pointer to 100 characters, so a long name is reported on its parent.
      this.add(unknown.length <= 100 ? unknown : pointer, 'not_allowed');
    }
    return value as Fields;
  }

  text(from: Fields, name: string, pointer: string): string | null | undefined {
    const value = from[name];
    if (value === undefined || typeof value === 'string') return value;
    return this.add(`${pointer}/${name}`, 'invalid_format');
  }

  /** A make or a model. */
  name(from: Fields, name: string, pointer: string): string | null | undefined {
    const value = this.text(from, name, pointer);
    if (value === undefined || value === null) return value;
    const cleaned = cleanText(value);
    const { length } = Array.from(cleaned);
    if (length === 0) return this.add(`${pointer}/${name}`, 'required');
    return length > 60 ? this.add(`${pointer}/${name}`, 'too_long') : cleaned;
  }

  integer(from: Fields, name: string, pointer: string, min: number, max: number): number | null | undefined {
    const value = from[name];
    if (value === undefined) return undefined;
    if (!Number.isInteger(value)) return this.add(`${pointer}/${name}`, 'invalid_format');
    const number = value as number;
    return number < min || number > max ? this.add(`${pointer}/${name}`, 'out_of_range') : number;
  }

  /** Refuses the body when anything was wrong. */
  finish(): void {
    if (this.errors.length > 0) throw new Refusal('/problems/invalid-fields', this.errors);
  }
}

const contactPointers: Record<ContactField, string> = {
  name: '#/contact/name',
  email: '#/contact/email',
  contactCountry: '#/contact/contactCountryCode',
  phone: '#/contact/phone',
};
const contactCodes: Record<ContactIssue, FieldCode> = {
  required: 'required',
  tooLong: 'too_long',
  emailFormat: 'invalid_format',
  phoneCharacters: 'invalid_format',
  phoneDigits: 'invalid_format',
};

/** The same rules as the form, applied again: a server never trusts the page. */
function readContact(body: BodyReader, value: unknown) {
  const pointer = '#/contact';
  const from = body.object(value, pointer, ['name', 'email', 'contactCountryCode', 'phone', 'replyBy']);
  if (from === null) return null;
  const before = body.errors.length;
  const replyBy =
    from.replyBy === undefined
      ? body.add(`${pointer}/replyBy`, 'required')
      : (replyChannels.find((channel) => channel === from.replyBy) ??
        body.add(`${pointer}/replyBy`, 'invalid_format'));
  const country = body.text(from, 'contactCountryCode', pointer);
  if (typeof country === 'string' && !/^[A-Z]{2}$/.test(country))
    body.add(`${pointer}/contactCountryCode`, 'invalid_format');
  const contact = {
    name: body.text(from, 'name', pointer) ?? '',
    email: body.text(from, 'email', pointer) ?? '',
    contactCountryCode: country ?? null,
    phone: body.text(from, 'phone', pointer) ?? undefined,
    replyBy: replyBy ?? 'email',
  };
  // A value of the wrong kind is named once, above.
  const named = new Set(body.errors.slice(before).map((error) => error.pointer));
  const issues = validateContact(contact);
  for (const field of Object.keys(issues) as ContactField[]) {
    const issue = issues[field];
    if (issue !== undefined && !named.has(contactPointers[field]))
      body.add(contactPointers[field], contactCodes[issue]);
  }
  return cleanContact(contact);
}

function readDestination(body: BodyReader, value: unknown, served: Served, needsPort: boolean) {
  const pointer = '#/destination';
  const from = body.object(value, pointer, ['countryCode', 'portId']);
  if (from === null) return null;
  const countryCode = body.text(from, 'countryCode', pointer);
  const portId = body.text(from, 'portId', pointer);
  if (from.countryCode === undefined) body.add(`${pointer}/countryCode`, 'required');
  else if (typeof countryCode === 'string' && !served.countryCodes.includes(countryCode))
    body.add(`${pointer}/countryCode`, 'not_allowed');
  else if (
    typeof countryCode === 'string' &&
    typeof portId === 'string' &&
    !isPortCompatible(portId, countryCode, served.ports)
  )
    body.add(`${pointer}/portId`, 'not_allowed');
  if (needsPort && from.portId === undefined) body.add(`${pointer}/portId`, 'required');
  return { countryCode, portId };
}

function readMessage(body: BodyReader, from: Fields, isRequired: boolean): string | undefined {
  const message = body.text(from, 'message', '#');
  if (message === null) return undefined;
  // A message that is there must say something, also when it is optional.
  const issue = messageIssue(message ?? '', isRequired || message !== undefined);
  if (issue !== null) body.add('#/message', issue === 'required' ? 'required' : 'too_long');
  return message === undefined ? undefined : cleanText(message);
}

function readWishes(body: BodyReader, value: unknown) {
  const pointer = '#/wishes';
  const from = body.object(value, pointer, [
    'make',
    'model',
    'bodyType',
    'yearFrom',
    'yearTo',
    'budgetMinUsd',
    'budgetMaxUsd',
  ]);
  if (from === null) return null;
  const range = (low: string, high: string, min: number, max: number) => {
    const least = body.integer(from, low, pointer, min, max);
    const most = body.integer(from, high, pointer, min, max);
    if (typeof least === 'number' && typeof most === 'number' && least > most)
      body.add(`${pointer}/${high}`, 'inverted_range');
    return [least, most];
  };
  const budget = budgetBounds(1);
  const bodyType = bodyTypeOrder.find((type) => type === from.bodyType);
  if (from.bodyType !== undefined && bodyType === undefined)
    body.add(`${pointer}/bodyType`, 'invalid_format');
  return {
    make: body.name(from, 'make', pointer),
    model: body.name(from, 'model', pointer),
    bodyType,
    years: range('yearFrom', 'yearTo', oldestYear, latestVehicleYear(new Date())),
    budgetUsd: range('budgetMinUsd', 'budgetMaxUsd', budget.min, budget.max),
  };
}

/** Where requests may be delivered. */
export interface Served {
  readonly countryCodes: readonly string[];
  readonly ports: readonly Port[];
}

/*
 * Both functions give the checked request with its fields in a fixed order, so
 * two bodies that say the same are the same request for an idempotency key.
 */

export function readQuoteRequest(value: unknown, served: Served) {
  const body = new BodyReader();
  const from = body.object(value, '#', ['stockId', 'destination', 'contact', 'message']);
  if (from === null) throw new Refusal('/problems/invalid-fields', body.errors);
  const id = body.text(from, 'stockId', '#');
  const stockId = typeof id !== 'string' || isStockIdForm(id) ? id : body.add('#/stockId', 'invalid_format');
  const request = {
    stockId,
    destination: readDestination(body, from.destination, served, true),
    contact: readContact(body, from.contact),
    message: readMessage(body, from, from.stockId === undefined),
  };
  body.finish();
  return request;
}

export function readSourcingRequest(value: unknown, served: Served) {
  const body = new BodyReader();
  const from = body.object(value, '#', ['wishes', 'destination', 'contact', 'message']);
  if (from === null) throw new Refusal('/problems/invalid-fields', body.errors);
  const request = {
    wishes: readWishes(body, from.wishes),
    destination: readDestination(body, from.destination, served, false),
    contact: readContact(body, from.contact),
    message: readMessage(body, from, false),
  };
  body.finish();
  return request;
}
