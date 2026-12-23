import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { useNavigate } from 'react-router';
import { beforeEach, describe, expect, it } from 'vitest';

import { RequestError, type RequestConfirmation, type RequestErrorCode } from '@/services';
import { renderInApp } from '@/test/renderApp';

import { AppRoutes } from './AppRoutes';

type Answer = RequestErrorCode | 'lost' | 'never' | 'sent';

/** Gives each send the next answer, then confirms. Remembers the keys and whether the page cancelled. */
function recorder(...answers: readonly Answer[]) {
  const queue = [...answers];
  const keys: (string | undefined)[] = [];
  const signals: (AbortSignal | undefined)[] = [];
  return {
    keys,
    signals,
    submit: (_request: unknown, signal?: AbortSignal, key?: string): Promise<RequestConfirmation> => {
      keys.push(key);
      signals.push(signal);
      const answer = queue.shift() ?? 'sent';
      if (answer === 'sent') {
        return Promise.resolve({ reference: `DEMO-X-000${String(keys.length)}`, isSimulated: true });
      }
      if (answer === 'never') return new Promise(() => undefined);
      return Promise.reject(
        answer === 'lost' ? new TypeError('Failed to fetch') : new RequestError(answer, 'In this test.'),
      );
    },
  };
}

const guide = '/guides/price-includes';
const triedNotice =
  'You tried to send this request earlier in this visit. If you send it again without changes, we will not receive it twice.';

function Moves({ to }: { readonly to: readonly string[] }) {
  const navigate = useNavigate();
  return to.map((href) => (
    <button key={href} type="button" onClick={() => void navigate(href)}>
      {`go ${href}`}
    </button>
  ));
}

const journeys = [
  { name: 'quote', route: '/quote?stock=STK165047', button: 'Send quote request', service: 'quoteService' },
  { name: 'sourcing', route: '/find-a-car', button: 'Send sourcing request', service: 'sourcingService' },
] as const;

const nameField = () => screen.findByRole('textbox', { name: /Full name/ });
const messageField = () => screen.getByRole('textbox', { name: /Message|Anything else/ });

beforeEach(() => {
  window.sessionStorage.clear();
});

describe.each(journeys)('a repeated $name request', ({ route, button, service }) => {
  async function send(...answers: readonly Answer[]) {
    const user = userEvent.setup({ delay: null });
    const recorded = recorder(...answers);
    renderInApp(
      <>
        <AppRoutes />
        <Moves to={[route, guide]} />
      </>,
      {
        route,
        initialDestination: { countryCode: 'LK', portId: 'LKHBA' },
        selectionStorage: window.sessionStorage,
        [service]: recorded,
      },
    );
    await fill(user);
    await press(user);
    return { user, ...recorded };
  }

  async function fill(user: UserEvent) {
    await user.type(await nameField(), 'Test Buyer');
    await user.type(screen.getByRole('textbox', { name: /Email address/ }), 'buyer@example.com');
    await user.type(messageField(), 'White, please');
  }
  const press = (user: UserEvent) => user.click(screen.getByRole('button', { name: button }));
  const tryAgain = async (user: UserEvent) =>
    user.click(await screen.findByRole('button', { name: 'Try again' }));
  const go = (user: UserEvent, target: string) =>
    user.click(screen.getByRole('button', { name: `go ${target}` }));
  const confirmed = () => screen.findByRole('heading', { name: /request complete/ });

  it.each<Answer>(['lost', 'unconfirmed', 'unavailable', 'rateLimited'])(
    'keeps its key when the answer was "%s" and the visitor tries again',
    async (answer) => {
      const { user, keys } = await send(answer, answer);
      await tryAgain(user);
      await waitFor(() => {
        expect(keys).toHaveLength(2);
      });
      await tryAgain(user);
      await confirmed();
      expect(keys).toHaveLength(3);
      expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
      expect(new Set(keys).size).toBe(1);
    },
  );

  it.each<Answer>(['invalidRequest', 'vehicleNotAvailable'])(
    'gets a new key after "%s", because that request is over',
    async (answer) => {
      const { user, keys } = await send(answer);
      await screen.findByRole('alert');
      await press(user);
      await confirmed();
      expect(new Set(keys).size).toBe(2);
    },
  );

  it('gets a new key after an edit', async () => {
    const { user, keys } = await send('unconfirmed');
    await screen.findByRole('alert');
    await user.type(messageField(), ' or silver');
    await tryAgain(user);
    await confirmed();
    expect(new Set(keys).size).toBe(2);
  });

  it('gets a new key when the shared destination changes', async () => {
    const { user, keys } = await send('unconfirmed');
    await screen.findByRole('alert');
    await user.selectOptions(screen.getByRole('combobox', { name: /Port of arrival/ }), 'LKCMB');
    await tryAgain(user);
    await confirmed();
    expect(new Set(keys).size).toBe(2);
  });

  it('keeps its key when the visitor leaves while it is sending, comes back and sends the same draft', async () => {
    const { user, keys, signals } = await send('never');
    await go(user, guide);
    expect(signals[0]?.aborted).toBe(true);
    await go(user, route);
    expect(await nameField()).toHaveValue('Test Buyer');
    await press(user);
    await confirmed();
    expect(keys).toHaveLength(2);
    expect(keys[0]).toMatch(/^[0-9a-f-]{36}$/);
    expect(keys[1]).toBe(keys[0]);
  });

  it.each<Answer>(['never', 'lost', 'unconfirmed', 'unavailable', 'rateLimited'])(
    'does not call the draft unsent when the visitor comes back after the answer "%s"',
    async (answer) => {
      const { user } = await send(answer);
      if (answer !== 'never') await screen.findByRole('alert');
      await go(user, guide);
      await go(user, route);
      expect(await nameField()).toHaveValue('Test Buyer');
      expect(screen.getByText(triedNotice)).toBeInTheDocument();
      expect(screen.queryByText(/unsent/)).not.toBeInTheDocument();
    },
  );

  it.each<Answer>(['invalidRequest', 'vehicleNotAvailable'])(
    'calls the draft unsent after "%s", because the service refused it',
    async (answer) => {
      const { user } = await send(answer);
      await screen.findByRole('alert');
      await go(user, guide);
      await go(user, route);
      expect(await screen.findByText(/^This is your unsent draft/)).toBeInTheDocument();
      expect(screen.queryByText(triedNotice)).not.toBeInTheDocument();
    },
  );

  it('gets a new key after Clear draft, also when the same details are typed again', async () => {
    const { user, keys } = await send('unconfirmed');
    await screen.findByRole('alert');
    await user.click(screen.getByRole('button', { name: 'Clear draft' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Clear draft' }));
    expect(await nameField()).toHaveValue('');
    await fill(user);
    await press(user);
    await confirmed();
    expect(new Set(keys).size).toBe(2);
  });

  it('is another request once the first one is confirmed', async () => {
    const { user, keys } = await send();
    await confirmed();
    await go(user, guide);
    await go(user, route);
    await fill(user);
    await press(user);
    await confirmed();
    expect(new Set(keys).size).toBe(2);
  });

  it('writes neither the key nor the request to storage or the address', async () => {
    const { keys } = await send('unconfirmed');
    await screen.findByRole('alert');
    const kept = JSON.stringify([
      Object.entries(window.sessionStorage),
      Object.entries(window.localStorage),
      screen.getByTestId('location').textContent,
      document.cookie,
    ]);
    expect(kept).not.toContain(keys[0]);
    expect(kept).not.toMatch(/Test Buyer|buyer@|White/);
  });
});
