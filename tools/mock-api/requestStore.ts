import { createHmac, randomBytes, randomInt } from 'node:crypto';

import { Refusal } from './problems';

export interface Confirmation {
  readonly reference: string;
  readonly isSimulated: true;
}

/** Without letters and digits that look alike, because a buyer may read a reference aloud. */
const referenceCharacters = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

const randomReference = (prefix: string) =>
  `${prefix}-${Array.from({ length: 8 }, () => referenceCharacters[randomInt(referenceCharacters.length)]).join('')}`;

/**
 * Remembers each idempotency key with its first answer, in memory, until the
 * process ends. Of the request it keeps only a hash, made with a secret that
 * exists in this process alone, so nobody can test a guess against it.
 *
 * This shows the behaviour and is no model for production: there, the key and
 * the request must be stored in one durable transaction, shared by every server.
 */
export class RequestStore {
  private readonly secret = randomBytes(32);
  private readonly limit: number;
  private readonly answers = new Map<
    string,
    { readonly hash: string; readonly confirmation: Confirmation }
  >();

  constructor(limit: number) {
    this.limit = limit;
  }

  /** The first answer of a repeat, or null for a new key. A key that was used for something else is refused. */
  find(key: string, path: string, request: unknown): Confirmation | null {
    const known = this.answers.get(key);
    if (known === undefined) return null;
    if (known.hash !== this.hash(path, request)) throw new Refusal('/problems/idempotency-key-reused');
    return known.confirmation;
  }

  /** Stores the request once. It never waits in between, so two attempts at the same time cannot both be the first. */
  accept(key: string, path: string, request: unknown, prefix: string): Confirmation {
    const known = this.find(key, path, request);
    if (known !== null) return known;
    if (this.answers.size >= this.limit)
      throw new Refusal('/problems/unavailable', [], { 'Retry-After': '60' });
    const confirmation = { reference: randomReference(prefix), isSimulated: true } as const;
    this.answers.set(key, { hash: this.hash(path, request), confirmation });
    return confirmation;
  }

  private hash(path: string, request: unknown): string {
    return createHmac('sha256', this.secret)
      .update(JSON.stringify([path, request]))
      .digest('base64url');
  }
}
