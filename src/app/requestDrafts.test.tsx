import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { useNavigate } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RequestError, type QuoteService, type RequestConfirmation } from '@/services';
import { renderInApp, type RenderAppOptions } from '@/test/renderApp';

import { AppRoutes } from './AppRoutes';

const vehicleQuote = '/quote?stock=STK165047';
const otherQuote = '/quote?stock=CCD-104233';
const generalQuote = '/quote';
const guide = '/guides/price-includes';

/** Client-side moves, as links and the browser's Back button make them. */
function Moves({ to }: { readonly to: readonly string[] }) {
  const navigate = useNavigate();
  return (
    <nav aria-label="Test moves">
      {to.map((href) => (
        <button key={href} type="button" onClick={() => void navigate(href)}>
          {`go ${href}`}
        </button>
      ))}
      <button type="button" onClick={() => void navigate(-1)}>
        go back
      </button>
    </nav>
  );
}

function open(route: string, options: RenderAppOptions = {}) {
  const view = renderInApp(
    <>
      <AppRoutes />
      <Moves
        to={[
          vehicleQuote,
          otherQuote,
          generalQuote,
          guide,
          '/find-a-car',
          '/find-a-car?make=Nissan&model=X-Trail&body=suv',
        ]}
      />
    </>,
    {
      route,
      initialDestination: { countryCode: 'LK', portId: 'LKHBA' },
      selectionStorage: window.sessionStorage,
      ...options,
    },
  );
  return { user: userEvent.setup(), view };
}

const go = (user: UserEvent, target: string) =>
  user.click(screen.getByRole('button', { name: `go ${target}` }));
const name = () => screen.findByRole('textbox', { name: /Full name/ });
const email = () => screen.getByRole('textbox', { name: /Email address/ });
const message = () => screen.getByRole('textbox', { name: /Message|What would you like/ });
const clearButton = () => screen.getByRole('button', { name: 'Clear draft' });
const restoredNotice = () => screen.queryByText('This is your unsent draft from earlier in this visit.');

async function fillQuote(user: UserEvent, who = 'Amaya Perera') {
  await user.type(await name(), who);
  await user.type(email(), 'amaya@example.com');
  await user.type(message(), 'Is it available?');
}

async function clearDraft(user: UserEvent) {
  await user.click(clearButton());
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Clear draft' }));
}

beforeEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
});

describe('an unsent quote request', () => {
  it('is still there after reading a guide and coming back', async () => {
    const { user } = open(vehicleQuote);
    await fillQuote(user);
    await user.click(screen.getByRole('radio', { name: 'WhatsApp' }));
    expect(restoredNotice()).not.toBeInTheDocument();
    await go(user, guide);
    expect(screen.queryByRole('textbox', { name: /Full name/ })).not.toBeInTheDocument();
    await go(user, 'back');
    expect(await name()).toHaveValue('Amaya Perera');
    expect(email()).toHaveValue('amaya@example.com');
    expect(message()).toHaveValue('Is it available?');
    expect(screen.getByRole('radio', { name: 'WhatsApp' })).toBeChecked();
    expect(restoredNotice()).toBeInTheDocument();
    // Coming back is not a send attempt, so nothing is marked as wrong.
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('never appears under another stock ID or in the general quote', async () => {
    const { user } = open(vehicleQuote);
    await fillQuote(user);
    await go(user, otherQuote);
    expect(await screen.findByRole('region', { name: 'Vehicle' })).toHaveTextContent('CCD-104233');
    expect(await name()).toHaveValue('');
    await user.type(await name(), 'Other person');
    await go(user, generalQuote);
    expect(await name()).toHaveValue('');
    expect(message()).toHaveValue('');
    await go(user, vehicleQuote);
    expect(await screen.findByRole('region', { name: 'Vehicle' })).toHaveTextContent('STK165047');
    expect(await name()).toHaveValue('Amaya Perera');
    await go(user, otherQuote);
    expect(await name()).toHaveValue('Other person');
  });

  it('is kept in memory only and goes with a reload', async () => {
    const { user, view } = open(vehicleQuote);
    await fillQuote(user);
    await go(user, guide);
    const kept = JSON.stringify([Object.entries(window.sessionStorage), Object.entries(window.localStorage)]);
    expect(kept).not.toMatch(/Amaya|amaya@|available/);
    expect(document.cookie).toBe('');
    expect(screen.getByTestId('location')).toHaveTextContent(guide);
    expect(screen.getByTestId('location')).not.toHaveTextContent(/Amaya|amaya/);
    view.unmount();
    open(vehicleQuote);
    expect(await name()).toHaveValue('');
    expect(restoredNotice()).not.toBeInTheDocument();
  });

  it('is removed once it is sent, and only that one', async () => {
    const { user } = open(otherQuote);
    await user.type(await name(), 'Other person');
    await go(user, vehicleQuote);
    await screen.findByText('STK165047');
    await fillQuote(user);
    await user.click(screen.getByRole('button', { name: /Send quote request/ }));
    await screen.findByRole('heading', { name: /Quote request complete/ });
    await go(user, guide);
    await go(user, vehicleQuote);
    expect(await name()).toHaveValue('');
    expect(message()).toHaveValue('');
    expect(restoredNotice()).not.toBeInTheDocument();
    await go(user, otherQuote);
    expect(await name()).toHaveValue('Other person');
  });

  it('stays after a failed send and when the visitor leaves while it is sending', async () => {
    // The second answer is a confirmation that arrives only after the visitor has left.
    let answer: (confirmation: RequestConfirmation) => void = () => undefined;
    const submit = vi
      .fn<QuoteService['submit']>()
      .mockRejectedValueOnce(new RequestError('unavailable', 'In this test.'))
      .mockReturnValueOnce(
        new Promise((resolve) => {
          answer = resolve;
        }),
      );
    const { user } = open(vehicleQuote, { quoteService: { submit } });
    await fillQuote(user);
    await user.click(screen.getByRole('button', { name: /Send quote request/ }));
    await screen.findByText('Your request was not sent');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    await go(user, guide);
    expect(submit).toHaveBeenCalledTimes(2);
    await act(async () => {
      answer({ reference: 'DEMO-Q-0001', isSimulated: true });
      await Promise.resolve();
    });
    await go(user, 'back');
    expect(await name()).toHaveValue('Amaya Perera');
    expect(screen.queryByText(/Quote request complete/)).not.toBeInTheDocument();
  });
});

describe('Clear draft', () => {
  it('asks first, and Keep draft changes nothing', async () => {
    const { user } = open(vehicleQuote);
    await fillQuote(user);
    await user.click(clearButton());
    const dialog = screen.getByRole('dialog', { name: 'Clear this draft?' });
    await user.click(within(dialog).getByRole('button', { name: 'Keep draft' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await name()).toHaveValue('Amaya Perera');
  });

  it('empties this form, says so, keeps focus and leaves the destination and other drafts alone', async () => {
    const { user } = open(otherQuote);
    await user.type(await name(), 'Other person');
    await go(user, vehicleQuote);
    await screen.findByText('STK165047');
    await fillQuote(user);
    const phoneCountry = screen.getByRole('combobox', { name: /Phone country code/ });
    await user.type(phoneCountry, '0094');
    await waitFor(() => {
      expect(phoneCountry).toHaveValue('Sri Lanka (\u2066+94\u2069)');
    });
    await clearDraft(user);
    expect(await name()).toHaveValue('');
    expect(email()).toHaveValue('');
    expect(message()).toHaveValue('');
    expect(screen.getByRole('combobox', { name: /Phone country code/ })).toHaveValue('');
    expect(screen.getByText('Draft cleared.')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /Port of arrival/ })).toHaveValue('LKHBA');
    await waitFor(() => {
      expect(clearButton()).toHaveFocus();
    });
    await go(user, guide);
    await go(user, vehicleQuote);
    expect(await name()).toHaveValue('');
    await go(user, otherQuote);
    expect(await name()).toHaveValue('Other person');
  });

  it('is unavailable while there is nothing to clear, and removes earlier errors', async () => {
    const { user } = open(vehicleQuote);
    await name();
    expect(clearButton()).toHaveAttribute('aria-disabled', 'true');
    expect(clearButton()).toHaveAccessibleDescription(/On a shared device, close this tab when you finish/);
    await user.type(await name(), 'A');
    await user.click(screen.getByRole('button', { name: /Send quote request/ }));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    await clearDraft(user);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(clearButton()).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('an unsent sourcing request', () => {
  const make = () => screen.getByRole('textbox', { name: 'Make' });
  const model = () => screen.getByRole('textbox', { name: 'Model' });
  const budget = () => screen.getByRole('textbox', { name: /Maximum budget/ });
  const similar = '/find-a-car?make=Nissan&model=X-Trail&body=suv';

  it('is kept separately for an open request and for each prefilled one', async () => {
    const { user } = open('/find-a-car');
    await user.type(make(), 'Toyota');
    await user.type(screen.getByRole('textbox', { name: 'Year from' }), '2019');
    await go(user, similar);
    expect(make()).toHaveValue('Nissan');
    expect(screen.getByRole('textbox', { name: 'Year from' })).toHaveValue('');
    await user.type(model(), ' Hybrid');
    await go(user, guide);
    await go(user, '/find-a-car');
    expect(make()).toHaveValue('Toyota');
    expect(screen.getByRole('textbox', { name: 'Year from' })).toHaveValue('2019');
    await go(user, similar);
    expect(model()).toHaveValue('X-Trail Hybrid');
  });

  it('goes back to what the link filled in when it is cleared', async () => {
    const { user } = open(similar);
    expect(clearButton()).toHaveAttribute('aria-disabled', 'true');
    await user.clear(make());
    await clearDraft(user);
    expect(make()).toHaveValue('Nissan');
    expect(model()).toHaveValue('X-Trail');
  });

  it('keeps the budget worth the same when the currency changes in between', async () => {
    const { user } = open('/find-a-car');
    const currency = () =>
      within(screen.getByRole('contentinfo')).getByRole('combobox', { name: /Currency/ });
    await user.type(budget(), '15,000');
    await go(user, guide);
    await user.selectOptions(currency(), 'JPY');
    await go(user, 'back');
    expect(screen.getByRole('textbox', { name: 'Maximum budget (JPY)' })).toHaveValue('2250000');
    await user.selectOptions(currency(), 'USD');
    expect(screen.getByRole('textbox', { name: 'Maximum budget (USD)' })).toHaveValue('15,000');
  });
});
