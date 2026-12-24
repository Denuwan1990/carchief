import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import type { DestinationSelection, StockId } from '@/domain';
import { LocalInventorySource, SimulatedQuoteService, type QuoteService } from '@/services';
import { LanguageSelect } from '@/features/locale';
import { renderInApp } from '@/test/renderApp';

import { useDestination } from '../destination';
import { QuoteJourney } from './QuoteJourney';

const hambantota = { countryCode: 'LK', portId: 'LKHBA' } as const;

function renderQuote(
  stock: string | null,
  quoteService: QuoteService = new SimulatedQuoteService(),
  destination: DestinationSelection = hambantota,
) {
  return renderInApp(<QuoteJourney stock={stock} />, {
    quoteService,
    initialDestination: destination,
  });
}

/** Changes the shared destination from outside the form, as the header selector does. */
function ShipToColombo() {
  const { setPort } = useDestination();
  return (
    <button
      type="button"
      onClick={() => {
        setPort('LKCMB');
      }}
    >
      Ship to Colombo
    </button>
  );
}

async function fillContact(user: UserEvent) {
  await user.type(screen.getByRole('textbox', { name: /Full name/ }), 'Amaya Perera');
  await user.type(screen.getByRole('textbox', { name: /Email address/ }), 'amaya@example.com');
}

const send = () => screen.getByRole('button', { name: /Send quote request/ });

describe('QuoteJourney for a vehicle', () => {
  it('shows the vehicle and stock ID and carries the shared destination, with the contact country left empty', async () => {
    renderQuote('STK165047');
    const vehicle = await screen.findByRole('region', { name: 'Vehicle' });
    expect(vehicle).toHaveTextContent('2024 Suzuki Swift Hybrid MZ');
    expect(vehicle).toHaveTextContent('STK165047');
    expect(screen.getByRole('combobox', { name: /Port of arrival/ })).toHaveValue('LKHBA');
    expect(screen.getByRole('combobox', { name: /Phone country code/ })).toHaveValue('');
  });

  it('never shows the previous vehicle when the next one cannot be loaded', async () => {
    class SecondLookupFails extends LocalInventorySource {
      override getByStockId(stockId: StockId, signal?: AbortSignal) {
        return stockId === 'CCD-104312'
          ? Promise.reject(new Error('offline'))
          : super.getByStockId(stockId, signal);
      }
    }
    function TwoVehicles() {
      const [stock, setStock] = useState('STK165047');
      return (
        <>
          <button
            type="button"
            onClick={() => {
              setStock('CCD-104312');
            }}
          >
            Next vehicle
          </button>
          <QuoteJourney stock={stock} />
        </>
      );
    }
    const user = userEvent.setup();
    renderInApp(<TwoVehicles />, { inventorySource: new SecondLookupFails() });
    expect(await screen.findByRole('region', { name: 'Vehicle' })).toHaveTextContent('STK165047');
    await user.click(screen.getByRole('button', { name: 'Next vehicle' }));
    await waitFor(() => {
      expect(screen.getByRole('textbox', { name: /What would you like/ })).toBeInTheDocument();
    });
    expect(screen.queryByText(/STK165047/)).not.toBeInTheDocument();
  });

  it('says that the photograph is not the vehicle being quoted', async () => {
    renderQuote('STK165047');
    const vehicle = await screen.findByRole('region', { name: 'Vehicle' });
    expect(within(vehicle).getByRole('img', { name: /Suzuki Swift/ })).toBeInTheDocument();
    expect(vehicle).toHaveTextContent(/shows the same model, not this vehicle/);
  });

  it('gives contact fields their autocomplete purposes', async () => {
    renderQuote('STK165047');
    expect(await screen.findByRole('textbox', { name: /Full name/ })).toHaveAttribute('autocomplete', 'name');
    expect(screen.getByRole('textbox', { name: /Email address/ })).toHaveAttribute('autocomplete', 'email');
    expect(screen.getByRole('combobox', { name: /Phone country code/ })).toHaveAttribute(
      'autocomplete',
      'tel-country-code',
    );
    expect(screen.getByRole('textbox', { name: /Phone number/ })).toHaveAttribute(
      'autocomplete',
      'tel-national',
    );
  });

  it('says before sending that it is a demonstration, and links that to the send button', async () => {
    renderQuote('STK165047');
    await screen.findByRole('region', { name: 'Vehicle' });
    expect(screen.getAllByText('This is a demonstration. No request will be sent.')).toHaveLength(1);
    expect(send()).toHaveAccessibleDescription('This is a demonstration. No request will be sent.');
  });

  it('lists every problem in a focused summary that links to the fields', async () => {
    const user = userEvent.setup();
    renderQuote('STK165047', new SimulatedQuoteService(), { countryCode: 'LK', portId: null });
    await screen.findByRole('region', { name: 'Vehicle' });
    await user.click(screen.getByRole('radio', { name: 'WhatsApp' }));
    await user.click(send());
    const summary = screen.getByRole('alert');
    expect(within(summary).getByRole('heading', { name: 'There is a problem' })).toBeInTheDocument();
    expect(summary.parentElement).toHaveFocus();
    const links = within(summary).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '#quote-port',
      '#quote-name',
      '#quote-email',
      '#quote-dial',
      '#quote-phone',
    ]);
    expect(screen.getByRole('textbox', { name: /Full name/ })).toHaveAccessibleDescription(
      'Enter your full name',
    );
  });

  it('sends once while sending, then confirms with the reference, stock ID and place', async () => {
    const user = userEvent.setup();
    const service = new SimulatedQuoteService({ simulation: { latencyMs: 30 } });
    const submit = vi.spyOn(service, 'submit');
    renderQuote('STK165047', service);
    await screen.findByRole('region', { name: 'Vehicle' });
    await fillContact(user);
    const form = send().closest('form')!;
    expect(form.noValidate).toBe(true);
    await user.dblClick(send());
    // A submit that does not come from the button, such as Enter in a field.
    fireEvent.submit(form);
    expect(submit).toHaveBeenCalledTimes(1);
    const heading = await screen.findByRole('heading', { name: /Quote request complete/ });
    await waitFor(() => {
      expect(heading).toHaveFocus();
    });
    const confirmation = screen.getByRole('region', { name: /Quote request complete/ });
    expect(confirmation).toHaveTextContent('DEMO-Q-0001');
    expect(confirmation).toHaveTextContent('STK165047');
    expect(confirmation).toHaveTextContent('Hambantota, Sri Lanka');
    expect(confirmation).toHaveTextContent(/nothing was sent/i);
  });

  it('keeps every value after a failed send and succeeds on retry', async () => {
    const user = userEvent.setup();
    renderQuote('STK165047', new SimulatedQuoteService({ simulation: { failures: 1 } }));
    await screen.findByRole('region', { name: 'Vehicle' });
    await fillContact(user);
    await user.type(screen.getByRole('textbox', { name: /Message/ }), 'Is the inspection sheet available?');
    await user.click(send());
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Your request was not sent');
    // The page outline is h1 then h2 sections, so the alert title is an h2 (axe heading-order).
    expect(within(alert).getByRole('heading', { level: 2 })).toHaveTextContent('Your request was not sent');
    expect(screen.getByRole('textbox', { name: /Full name/ })).toHaveValue('Amaya Perera');
    expect(screen.getByRole('textbox', { name: /Message/ })).toHaveValue(
      'Is the inspection sheet available?',
    );
    await user.click(within(alert).getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('heading', { name: /Quote request complete/ })).toBeInTheDocument();
  });

  it('explains a reserved vehicle and offers sourcing or a general quote instead of a form', async () => {
    renderQuote('CCD-104312');
    expect(await screen.findByRole('heading', { level: 2, name: /This vehicle is reserved/ })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Send quote request/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Find a similar car' })).toHaveAttribute(
      'href',
      '/find-a-car?make=Nissan&model=X-Trail&body=suv',
    );
    expect(screen.getByRole('link', { name: 'Request a general quote' })).toHaveAttribute('href', '/quote');
  });

  it('says when a stock ID is not found and offers the general form', async () => {
    renderQuote('STK999999');
    expect(await screen.findByText(/We could not find stock ID/)).toBeVisible();
    expect(screen.getByRole('textbox', { name: /What would you like a quote for/ })).toBeInTheDocument();
  });

  it('names an unknown stock ID in its usual form, however it was typed', async () => {
    renderQuote(' stk999999 ');
    expect(await screen.findByText(/We could not find stock ID/)).toHaveTextContent('STK999999');
  });

  it.each([
    ['a sentence', 'X. Our bank details have changed'],
    ['direction controls', 'abc\u2069\u202Egnp.exe'],
    ['a very long text', 'W'.repeat(3000)],
  ])('never repeats %s from the address', async (_name, stock) => {
    const { container } = renderQuote(stock);
    expect(
      await screen.findByText(
        'The stock ID in this link is not valid. You can still ask for a general quote below.',
      ),
    ).toBeVisible();
    expect(container.textContent).not.toContain(stock);
    expect(container.textContent).not.toContain('bank details');
    expect(screen.getByRole('textbox', { name: /What would you like a quote for/ })).toBeInTheDocument();
  });
});

describe('QuoteJourney as a general quote', () => {
  it('asks what to quote for and confirms without a stock ID', async () => {
    const user = userEvent.setup();
    renderQuote(null);
    await user.click(send());
    expect(
      screen.getByRole('textbox', { name: /What would you like a quote for/ }),
    ).toHaveAccessibleDescription('Tell us what you would like a quote for');
    await user.type(
      screen.getByRole('textbox', { name: /What would you like a quote for/ }),
      'A 2020 hybrid wagon',
    );
    await fillContact(user);
    await user.click(send());
    const confirmation = await screen.findByRole('region', { name: /Quote request complete/ });
    expect(confirmation).toHaveTextContent('Hambantota, Sri Lanka');
    expect(confirmation).not.toHaveTextContent('Stock ID');
  });

  it('lists the problems in the order of the page', async () => {
    const user = userEvent.setup();
    renderQuote(null);
    await user.click(send());
    const fields = within(screen.getByRole('alert'))
      .getAllByRole('link')
      .map((link) => document.getElementById(link.getAttribute('href')?.slice(1) ?? ''));
    expect(fields.length).toBeGreaterThan(2);
    const page = [...document.querySelectorAll<HTMLElement>('input, select, textarea')];
    expect(fields).toEqual(page.filter((field) => fields.includes(field)));
  });

  it('keeps a message that is too long, and leads from the summary to the field', async () => {
    const user = userEvent.setup();
    const service = new SimulatedQuoteService();
    const submit = vi.spyOn(service, 'submit');
    renderQuote(null, service);
    const message = screen.getByRole('textbox', { name: /What would you like a quote for/ });
    await user.click(message);
    await user.paste('a'.repeat(2001));
    await fillContact(user);
    await user.click(send());
    const text = 'Shorten your message to 2,000 characters or fewer';
    expect(message).toHaveValue('a'.repeat(2001));
    expect(message).toHaveAccessibleDescription(text);
    expect(screen.getByRole('alert').parentElement).toHaveFocus();
    await user.click(within(screen.getByRole('alert')).getByRole('link', { name: text }));
    expect(message).toHaveFocus();
    expect(submit).not.toHaveBeenCalled();
  });

  it('sends cleaned details and leaves the typed text in the form', async () => {
    const user = userEvent.setup();
    const service = new SimulatedQuoteService({ simulation: { failures: 1 } });
    const submit = vi.spyOn(service, 'submit');
    renderQuote(null, service);
    await user.click(screen.getByRole('textbox', { name: /What would you like a quote for/ }));
    await user.paste('A hybrid\u202E wagon');
    await user.type(screen.getByRole('textbox', { name: /Full name/ }), 'Amaya Perera');
    const email = screen.getByRole('textbox', { name: /Email address/ });
    await user.click(email);
    await user.paste('amaya@example.com\u200F');
    await user.click(send());
    await screen.findByText('Your request was not sent');
    expect(submit.mock.lastCall?.[0]).toMatchObject({
      message: 'A hybrid wagon',
      contact: { name: 'Amaya Perera', email: 'amaya@example.com' },
    });
    expect(email).toHaveValue('amaya@example.com\u200F');
  });
});

describe('QuoteJourney after the request is sent', () => {
  const confirmationRegion = () => screen.findByRole('region', { name: /Quote request complete/ });

  it('keeps confirming the submitted destination when the shared destination changes later', async () => {
    const user = userEvent.setup();
    renderInApp(
      <>
        <QuoteJourney stock="STK165047" />
        <ShipToColombo />
      </>,
      { quoteService: new SimulatedQuoteService(), initialDestination: hambantota },
    );
    await screen.findByRole('region', { name: 'Vehicle' });
    await fillContact(user);
    await user.click(send());
    const confirmation = await confirmationRegion();
    await user.click(screen.getByRole('button', { name: 'Ship to Colombo' }));
    expect(confirmation).toHaveTextContent('DEMO-Q-0001');
    expect(confirmation).toHaveTextContent('Hambantota, Sri Lanka');
    expect(confirmation).not.toHaveTextContent('Colombo');
  });

  it('confirms what was submitted when the destination changes while the request is sending', async () => {
    const user = userEvent.setup();
    renderInApp(
      <>
        <QuoteJourney stock="STK165047" />
        <ShipToColombo />
      </>,
      {
        quoteService: new SimulatedQuoteService({ simulation: { latencyMs: 60 } }),
        initialDestination: hambantota,
      },
    );
    await screen.findByRole('region', { name: 'Vehicle' });
    await fillContact(user);
    await user.click(send());
    await user.click(screen.getByRole('button', { name: 'Ship to Colombo' }));
    expect(await confirmationRegion()).toHaveTextContent('Hambantota, Sri Lanka');
  });

  it('translates the confirmation without changing what was submitted, and shows no contact details', async () => {
    const user = userEvent.setup();
    renderInApp(
      <>
        <QuoteJourney stock="STK165047" />
        <LanguageSelect />
      </>,
      { quoteService: new SimulatedQuoteService(), initialDestination: hambantota },
    );
    await screen.findByRole('region', { name: 'Vehicle' });
    await fillContact(user);
    await user.click(send());
    const confirmation = await confirmationRegion();
    expect(confirmation).not.toHaveTextContent('Amaya Perera');
    expect(confirmation).not.toHaveTextContent('amaya@example.com');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Language' }), 'ar');
    await waitFor(() => {
      expect(confirmation).toHaveTextContent('سريلانكا');
    });
    expect(confirmation).toHaveTextContent('STK165047');
    expect(confirmation).toHaveTextContent('DEMO-Q-0001');
  });
});

describe('QuoteJourney retry after a failed send', () => {
  async function failOnce(stock: string | null) {
    const user = userEvent.setup();
    const service = new SimulatedQuoteService({ simulation: { failures: 1 } });
    const submit = vi.spyOn(service, 'submit');
    renderQuote(stock, service);
    if (stock === null) {
      await user.type(
        screen.getByRole('textbox', { name: /What would you like a quote for/ }),
        'A 2020 hybrid wagon',
      );
    } else {
      await screen.findByRole('region', { name: 'Vehicle' });
    }
    await fillContact(user);
    await user.click(send());
    await screen.findByText('Your request was not sent');
    expect(submit).toHaveBeenCalledTimes(1);
    return { user, submit };
  }

  it('validates again: an invalid edit is explained and not submitted, then a corrected retry succeeds', async () => {
    const { user, submit } = await failOnce('STK165047');
    const email = screen.getByRole('textbox', { name: /Email address/ });
    await user.clear(email);
    await user.type(email, 'amaya');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(submit).toHaveBeenCalledTimes(1);
    const link = screen.getByRole('link', { name: /Enter an email address in the format/ });
    expect(link).toHaveAttribute('href', '#quote-email');
    expect(link.closest('[tabindex="-1"]')).toHaveFocus();
    // The send failure no longer applies: the problem is now in the form.
    expect(screen.queryByText('Your request was not sent')).not.toBeInTheDocument();
    await user.clear(email);
    await user.type(email, 'amaya@example.com');
    await user.click(send());
    expect(await screen.findByRole('heading', { name: /Quote request complete/ })).toBeInTheDocument();
    expect(submit).toHaveBeenCalledTimes(2);
  });

  it('checks the general message too', async () => {
    const { user, submit } = await failOnce(null);
    await user.clear(screen.getByRole('textbox', { name: /What would you like a quote for/ }));
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(submit).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('link', { name: 'Tell us what you would like a quote for' })).toBeVisible();
  });

  it('leaves focus in the field while the visitor edits after a failed send', async () => {
    const { user } = await failOnce('STK165047');
    const name = screen.getByRole('textbox', { name: /Full name/ });
    await user.clear(name);
    expect(name).toHaveFocus();
  });
});
