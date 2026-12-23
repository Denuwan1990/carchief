import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { RequestError, type RequestConfirmation, type RequestErrorCode, type RequestField } from '@/services';
import { CurrencySelect } from '@/features/locale';
import { renderInApp } from '@/test/renderApp';

import { QuoteJourney } from './QuoteJourney';
import { SourcingForm } from './SourcingForm';

const confirmation: RequestConfirmation = { reference: 'DEMO-Q-0001', isSimulated: true };

/** Answers each send with the next error, then with a confirmation. */
function answers(...errors: readonly Error[]) {
  const queue = [...errors];
  const requests: unknown[] = [];
  return {
    requests,
    submit: (request: unknown): Promise<RequestConfirmation> => {
      requests.push(request);
      const error = queue.shift();
      return error === undefined ? Promise.resolve(confirmation) : Promise.reject(error);
    },
  };
}

const refusal = (code: RequestErrorCode, fields?: readonly RequestField[]) =>
  new RequestError(code, 'In this test.', fields);

const forms = [
  {
    name: 'quote',
    open: (service: ReturnType<typeof answers>) =>
      renderInApp(<QuoteJourney stock="STK165047" />, {
        quoteService: service,
        initialDestination: { countryCode: 'LK', portId: 'LKHBA' },
      }),
    button: 'Send quote request',
  },
  {
    name: 'sourcing',
    open: (service: ReturnType<typeof answers>) =>
      renderInApp(<SourcingForm prefill={{ make: 'Nissan' }} />, {
        sourcingService: service,
        initialDestination: { countryCode: 'LK', portId: 'LKHBA' },
      }),
    button: 'Send sourcing request',
  },
] as const;

const nameField = () => screen.getByRole('textbox', { name: /Full name/ });
const emailField = () => screen.getByRole('textbox', { name: /Email address/ });
const messageField = () => screen.getByRole('textbox', { name: /Message|Anything else/ });

async function fill(user: UserEvent) {
  await user.type(await screen.findByRole('textbox', { name: /Full name/ }), 'Test Buyer');
  await user.type(emailField(), 'buyer@example.test');
  await user.type(messageField(), 'White, please');
}

function expectEveryValueKept() {
  expect(nameField()).toHaveValue('Test Buyer');
  expect(emailField()).toHaveValue('buyer@example.test');
  expect(messageField()).toHaveValue('White, please');
}

describe.each(forms)('a $name request that fails', ({ name, open, button }) => {
  async function sendWith(...errors: readonly Error[]) {
    const user = userEvent.setup();
    const service = answers(...errors);
    open(service);
    await fill(user);
    await user.click(screen.getByRole('button', { name: button }));
    return { user, service, alert: await screen.findByRole('alert') };
  }

  /** Sends, and answers only when told to, so the form can be used while it is sending. */
  async function sendSlowly() {
    const user = userEvent.setup();
    let reject: (error: Error) => void = () => undefined;
    open({
      requests: [],
      submit: () =>
        new Promise((_resolve, fail) => {
          reject = fail;
        }),
    });
    await fill(user);
    await user.click(screen.getByRole('button', { name: button }));
    const release = (error: Error) =>
      act(async () => {
        reject(error);
        await Promise.resolve();
      });
    return { user, release };
  }

  it.each([
    ['unavailable', refusal('unavailable'), 'Your request was not sent', /still in the form/],
    [
      'unconfirmed',
      refusal('unconfirmed'),
      'We could not confirm that your request arrived',
      /If you try again without changes, we will not receive it twice/,
    ],
    [
      'an error of another kind',
      new TypeError('Failed to fetch'),
      'We could not confirm that your request arrived',
      /If you try again without changes, we will not receive it twice/,
    ],
    ['rateLimited', refusal('rateLimited'), 'Too many requests', /Wait a little, then try again/],
  ])('%s: says what happened, keeps every value and sends again', async (_code, error, title, body) => {
    const { user, service, alert } = await sendWith(error);
    expect(within(alert).getByRole('heading', { level: 2 })).toHaveTextContent(title);
    expect(alert).toHaveTextContent(body);
    expectEveryValueKept();
    await user.click(within(alert).getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: /request complete/ })).toBeInTheDocument();
    expect(service.requests).toHaveLength(2);
  });

  it.each(['unavailable', 'rateLimited'] as const)(
    'after a lost answer, %s does not take back that the request may have arrived',
    async (code) => {
      const { user, service } = await sendWith(refusal('unconfirmed'), refusal(code), refusal(code));
      for (const attempts of [2, 3]) {
        await user.click(screen.getByRole('button', { name: 'Try again' }));
        await waitFor(() => {
          expect(service.requests).toHaveLength(attempts);
        });
        expect(await screen.findByRole('button', { name: 'Try again' })).toBeEnabled();
        expect(screen.getByRole('alert')).toHaveTextContent('We could not confirm that your request arrived');
      }
      // Another request has no lost answer behind it, so its own failure is certain again.
      await user.type(messageField(), '!');
      await user.click(screen.getByRole('button', { name: button }));
      await waitFor(() => {
        expect(screen.queryByRole('heading', { name: /request complete/ })).toBeInTheDocument();
      });
    },
  );

  it('keeps focus on Try again when the second attempt fails too', async () => {
    const { user, service } = await sendWith(refusal('unavailable'), refusal('unavailable'));
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await waitFor(() => {
      expect(service.requests).toHaveLength(2);
    });
    expect(await screen.findByRole('button', { name: 'Try again' })).toHaveFocus();
  });

  it('writes the message again when the second attempt fails too, and says once that it is sending', async () => {
    const { user, release } = await sendSlowly();
    await release(refusal('unavailable'));
    const first = screen.getByText('Your request was not sent');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Your request was not sent')).toBe(first);
    const sending = screen.getAllByRole('status').filter((status) => status.textContent === 'Sending');
    expect(sending).toHaveLength(1);
    expect(screen.getByRole('alert')).not.toContainElement(sending[0] ?? null);
    await release(refusal('unavailable'));
    expect(screen.getByText('Your request was not sent')).not.toBe(first);
  });

  it('invalidRequest: still says so when the refused field changed while sending', async () => {
    const { user, release } = await sendSlowly();
    await user.type(emailField(), '.uk');
    await release(refusal('invalidRequest', ['email']));
    expect(screen.getByRole('alert')).toHaveTextContent('Some details were not accepted. Check the form.');
    expect(emailField()).toBeValid();
  });

  it('invalidRequest: leads to the refused field, until that field changes', async () => {
    const { user, alert } = await sendWith(refusal('invalidRequest', ['email']));
    expect(alert).toHaveTextContent('There is a problem');
    expect(alert.parentElement).toHaveFocus();
    const link = within(alert).getByRole('link', { name: 'Email address: check this field' });
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
    expectEveryValueKept();
    expect(emailField()).toBeInvalid();
    expect(emailField()).toHaveAccessibleDescription('Check this field.');
    expect(nameField()).toBeValid();
    await user.click(link);
    expect(emailField()).toHaveFocus();
    await user.type(emailField(), '.uk');
    expect(emailField()).toBeValid();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: button }));
    expect(await screen.findByRole('heading', { name: /request complete/ })).toBeInTheDocument();
  });

  it('invalidRequest: takes focus again when the same value is refused twice', async () => {
    const again = refusal('invalidRequest', ['email']);
    const { user, service } = await sendWith(again, again);
    await user.click(screen.getByRole('button', { name: button }));
    await waitFor(() => {
      expect(service.requests).toHaveLength(2);
    });
    expect((await screen.findByRole('alert')).parentElement).toHaveFocus();
  });

  it.each([
    ['no field', []],
    ['a field that is not in the form', ['other']],
  ] as const)('invalidRequest with %s: asks to check the form', async (_name, fields) => {
    const { alert } = await sendWith(refusal('invalidRequest', fields));
    expect(alert).toHaveTextContent('Some details were not accepted. Check the form.');
    expect(within(alert).queryByRole('link')).not.toBeInTheDocument();
    expectEveryValueKept();
  });

  it('invalidRequest: marks each refused field in the order of the page', async () => {
    const fields = ['message', 'replyBy', 'phone', 'contactCountry', 'name', 'port', 'country'] as const;
    const { alert } = await sendWith(refusal('invalidRequest', fields));
    const links = within(alert).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href')?.replace(`#${name}-`, ''))).toEqual([
      'country',
      'port',
      'name',
      'reply',
      'dial',
      'phone',
      'message',
    ]);
    expect(screen.getAllByText('Check this field.')).toHaveLength(fields.length);
    for (const link of links) {
      await userEvent.click(link);
      const target = document.getElementById(link.getAttribute('href')?.slice(1) ?? '');
      expect(target).toContainElement(document.activeElement as HTMLElement);
    }
  });
});

describe('a request that the service refuses because of its content', () => {
  it('vehicleNotAvailable: offers a similar car or a general quote, not another try', async () => {
    const user = userEvent.setup();
    forms[0].open(answers(refusal('vehicleNotAvailable')));
    await fill(user);
    await user.click(screen.getByRole('button', { name: forms[0].button }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('This vehicle is no longer available');
    expect(within(alert).getByRole('link', { name: 'Find a similar car' })).toHaveAttribute(
      'href',
      expect.stringContaining('/find-a-car?make=Suzuki'),
    );
    expect(within(alert).getByRole('link', { name: 'Request a general quote' })).toHaveAttribute(
      'href',
      '/quote',
    );
    expect(within(alert).queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
    expectEveryValueKept();
  });

  it('moves focus to the message when Try again leads to an answer without that button', async () => {
    const user = userEvent.setup();
    forms[0].open(answers(refusal('unavailable'), refusal('vehicleNotAvailable')));
    await fill(user);
    await user.click(screen.getByRole('button', { name: forms[0].button }));
    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('This vehicle is no longer available')).toBeVisible();
    expect(screen.getByRole('alert').parentElement).toHaveFocus();
  });

  it('never speaks of a vehicle in a request without one', async () => {
    const user = userEvent.setup();
    forms[1].open(answers(refusal('vehicleNotAvailable')));
    await fill(user);
    await user.click(screen.getByRole('button', { name: forms[1].button }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Your request was not sent');
  });

  it('marks both years, and keeps a refused budget marked in another currency', async () => {
    const user = userEvent.setup();
    renderInApp(
      <>
        <CurrencySelect />
        <SourcingForm prefill={{}} />
      </>,
      {
        sourcingService: answers(refusal('invalidRequest', ['year', 'budget'])),
        initialDestination: { countryCode: 'LK', portId: 'LKHBA' },
      },
    );
    await fill(user);
    const budget = screen.getByRole('textbox', { name: /Maximum budget/ });
    await user.type(budget, '9000');
    await user.click(screen.getByRole('button', { name: 'Send sourcing request' }));
    await screen.findByRole('alert');
    expect(screen.getByRole('textbox', { name: 'Year from' })).toBeInvalid();
    expect(screen.getByRole('textbox', { name: 'Year to' })).toBeInvalid();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Currency' }), 'JPY');
    expect(budget).not.toHaveValue('9000');
    expect(budget).toBeInvalid();
    // The same digits in yen are another amount, which nobody has refused.
    await user.clear(budget);
    await user.type(budget, '9000');
    expect(budget).not.toHaveAccessibleDescription('Check this field.');
  });

  it('marks the wishes of a sourcing request', async () => {
    const user = userEvent.setup();
    forms[1].open(answers(refusal('invalidRequest', ['budget', 'year', 'model', 'make'])));
    await fill(user);
    await user.click(screen.getByRole('button', { name: forms[1].button }));
    const links = within(await screen.findByRole('alert')).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '#sourcing-make',
      '#sourcing-model',
      '#sourcing-year-from',
      '#sourcing-budget',
    ]);
    await user.type(screen.getByRole('textbox', { name: 'Year to' }), '2021');
    expect(screen.queryByRole('link', { name: /^Year from/ })).not.toBeInTheDocument();
  });
});
