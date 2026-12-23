import { describe, expect, it } from 'vitest';

import type { RequestService } from '@/services';

export interface RequestServiceContract<T> {
  readonly name: string;
  readonly create: () => RequestService<T>;
  /** Two valid requests that differ. */
  readonly request: T;
  readonly otherRequest: T;
}

const firstKey = '2f1c0d5e-7a0b-4a53-9a43-0d6f3f1f9f10';
const secondKey = '7b9e1f52-3c6d-4e0f-8a21-5d4c3b2a1f00';

/** What every quotation and sourcing service must do with an idempotency key, whatever is behind it. */
export function describeRequestService<T>({
  name,
  create,
  request,
  otherRequest,
}: RequestServiceContract<T>) {
  describe(`${name}: idempotency key`, () => {
    it('answers a repeat of the same request with the first confirmation', async () => {
      const service = create();
      const first = await service.submit(request, undefined, firstKey);
      await expect(service.submit(request, undefined, firstKey)).resolves.toEqual(first);
    });

    it('stores one request when both attempts arrive together', async () => {
      const service = create();
      const [first, second] = await Promise.all([
        service.submit(request, undefined, firstKey),
        service.submit(request, undefined, firstKey),
      ]);
      expect(second).toEqual(first);
    });

    it('stores another request for another key', async () => {
      const service = create();
      const first = await service.submit(request, undefined, firstKey);
      const second = await service.submit(request, undefined, secondKey);
      expect(second.reference).not.toBe(first.reference);
    });

    it('stores another request each time when there is no key', async () => {
      const service = create();
      const first = await service.submit(request);
      expect((await service.submit(request)).reference).not.toBe(first.reference);
    });

    it('refuses a key that was used for another request, and never confirms that one', async () => {
      const service = create();
      await service.submit(request, undefined, firstKey);
      await expect(service.submit(otherRequest, undefined, firstKey)).rejects.toMatchObject({
        code: 'invalidRequest',
        fields: [],
      });
    });
  });
}
