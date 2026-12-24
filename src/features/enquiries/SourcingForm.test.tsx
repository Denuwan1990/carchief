import { fireEvent, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { DestinationSelection } from '@/domain';
import { CurrencySelect } from '@/features/locale';
import { SimulatedSourcingService } from '@/services';
import { renderInApp } from '@/test/renderApp';

import { useDestination } from '../destination';
import { SourcingForm, type SourcingPrefill } from './SourcingForm';

function renderSourcing(
  prefill: SourcingPrefill = {},
  destination: DestinationSelection = { countryCode: 'LK', portId: 'LKHBA' },
) {
  return renderInApp(<SourcingForm prefill={prefill} />, {
    sourcingService: new SimulatedSourcingService(),
    initialDestination: destination,
  });
}

async function fillContact(user: UserEvent) {
  await user.type(screen.getByRole('textbox', { name: /Full name/ }), 'Wanjiru Kamau');
  await user.type(screen.getByRole('textbox', { name: /Email address/ }), 'wanjiru@example.com');
}

const send = () => screen.getByRole('button', { name: /Send sourcing request/ });
const budget = () => screen.getByRole('textbox', { name: /Maximum budget/ });

describe('SourcingForm', () => {
  it('starts from the make, model and body type it was given, and the shared destination', () => {
    renderSourcing({ make: 'Nissan', model: 'X-Trail', bodyType: 'suv' });
    expect(screen.getByRole('textbox', { name: /^Make/ })).toHaveValue('Nissan');
    expect(screen.getByRole('textbox', { name: /^Model/ })).toHaveValue('X-Trail');
    expect(screen.getByRole('combobox', { name: /Body type/ })).toHaveValue('suv');
    expect(screen.getByRole('combobox', { name: /Destination country/ })).toHaveValue('LK');
  });

  it('says before sending that it is a demonstration, and links that to the send button', () => {
    renderSourcing();
    expect(screen.getAllByText('This is a demonstration. No request will be sent.')).toHaveLength(1);
    expect(send()).toHaveAccessibleDescription('This is a demonstration. No request will be sent.');
  });

  it('reports an inverted year range on the "to" field', async () => {
    const user = userEvent.setup();
    renderSourcing();
    await user.type(screen.getByRole('textbox', { name: /Year from/ }), '2022');
    await user.type(screen.getByRole('textbox', { name: /Year to/ }), '2019');
    await fillContact(user);
    await user.click(send());
    expect(screen.getByRole('textbox', { name: /Year to/ })).toHaveAccessibleDescription(
      'Year to must be the same as or later than year from',
    );
  });

  it('asks for the budget as a whole number', async () => {
    const user = userEvent.setup();
    renderSourcing();
    await user.type(screen.getByRole('textbox', { name: /Maximum budget/ }), '12000.50');
    await fillContact(user);
    await user.click(send());
    expect(screen.getByRole('textbox', { name: /Maximum budget/ })).toHaveAccessibleDescription(
      'Enter the budget as a whole number',
    );
  });

  it.each([
    ['0', 'USD', 'Enter a budget from USD 1 to USD 10,000,000'],
    ['10000001', 'USD', 'Enter a budget from USD 1 to USD 10,000,000'],
    ['9'.repeat(400), 'USD', 'Enter a budget from USD 1 to USD 10,000,000'],
    ['50', 'JPY', 'Enter a budget from JPY 150 to JPY 1,500,000,000'],
  ])('refuses a budget of %s %s with the limits in that currency', async (typed, currency, message) => {
    const user = userEvent.setup();
    const service = new SimulatedSourcingService();
    const submit = vi.spyOn(service, 'submit');
    renderInApp(
      <>
        <SourcingForm prefill={{}} />
        <CurrencySelect />
      </>,
      { sourcingService: service, initialDestination: { countryCode: 'LK', portId: 'LKHBA' } },
    );
    await user.selectOptions(screen.getByRole('combobox', { name: /Currency/ }), currency);
    await user.click(budget());
    await user.paste(typed);
    await fillContact(user);
    await user.click(send());
    // The amount and its currency are joined by a no-break space.
    const description = budget().getAttribute('aria-describedby');
    expect(document.getElementById(description ?? '')?.textContent.replace(/\u00A0/g, ' ')).toContain(
      message,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(message);
    expect(submit).not.toHaveBeenCalled();
  });

  it.each([
    ['12000000', 'USD', 'JPY'],
    ['50', 'JPY', 'USD'],
    ['149', 'JPY', 'USD'],
    ['1', 'AUD', 'USD'],
    ['1500000074', 'JPY', 'USD'],
    ['9'.repeat(22), 'USD', 'JPY'],
    ['9'.repeat(400), 'USD', 'JPY'],
  ])('keeps a budget of %s %s out of range when the currency becomes %s', async (typed, from, to) => {
    const user = userEvent.setup();
    renderInApp(
      <>
        <SourcingForm prefill={{}} />
        <CurrencySelect />
      </>,
      { initialDestination: { countryCode: 'LK', portId: 'LKHBA' } },
    );
    const currency = screen.getByRole('combobox', { name: /Currency/ });
    await user.selectOptions(currency, from);
    await user.click(budget());
    await user.paste(typed);
    await user.selectOptions(currency, to);
    expect((budget() as HTMLInputElement).value).toMatch(/^\d+$/);
    await fillContact(user);
    await user.click(send());
    expect(budget()).toHaveAccessibleDescription(/^Enter a budget from/);
  });

  it('keeps a message that is too long and says how to correct it', async () => {
    const user = userEvent.setup();
    renderSourcing();
    const message = screen.getByRole('textbox', { name: /Anything else/ });
    await user.click(message);
    await user.paste('a'.repeat(2001));
    await fillContact(user);
    await user.click(send());
    expect(message).toHaveValue('a'.repeat(2001));
    expect(message).toHaveAccessibleDescription('Shorten your message to 2,000 characters or fewer');
  });

  it('needs a destination country and links the summary to it', async () => {
    const user = userEvent.setup();
    renderSourcing({}, { countryCode: null, portId: null });
    await fillContact(user);
    await user.click(send());
    const summary = screen.getByRole('alert');
    expect(within(summary).getByRole('link', { name: 'Choose a destination country' })).toHaveAttribute(
      'href',
      '#sourcing-country',
    );
  });

  it('confirms with a reference that names the wish and the place', async () => {
    const user = userEvent.setup();
    renderSourcing({ make: 'Nissan', model: 'X-Trail' });
    await fillContact(user);
    await user.click(send());
    const confirmation = await screen.findByRole('region', { name: /Sourcing request complete/ });
    expect(confirmation).toHaveTextContent('DEMO-S-0001');
    expect(confirmation).toHaveTextContent('Nissan X-Trail');
    expect(confirmation).toHaveTextContent('Hambantota, Sri Lanka');
    expect(confirmation).toHaveTextContent(/nothing was sent/i);
  });
});

function ShipToMombasa() {
  const { setPort } = useDestination();
  return (
    <button
      type="button"
      onClick={() => {
        setPort('KEMBA');
      }}
    >
      Ship to Mombasa
    </button>
  );
}

describe('SourcingForm after the request is sent', () => {
  it('keeps confirming the submitted destination when the shared destination changes later', async () => {
    const user = userEvent.setup();
    renderInApp(
      <>
        <SourcingForm prefill={{ make: 'Nissan', model: 'X-Trail' }} />
        <ShipToMombasa />
      </>,
      {
        sourcingService: new SimulatedSourcingService(),
        initialDestination: { countryCode: 'LK', portId: 'LKHBA' },
      },
    );
    await fillContact(user);
    await user.click(send());
    const confirmation = await screen.findByRole('region', { name: /Sourcing request complete/ });
    await user.click(screen.getByRole('button', { name: 'Ship to Mombasa' }));
    expect(confirmation).toHaveTextContent('DEMO-S-0001');
    expect(confirmation).toHaveTextContent('Hambantota, Sri Lanka');
    expect(confirmation).not.toHaveTextContent('Mombasa');
  });

  /*
   * The two duties a form has beside its button: `noValidate`, so required fields
   * and radios never bring up the browser's own message, and a handler that
   * refuses a second submit however it arrives (see `isUnavailable` in Button).
   */
  it('shows its own errors only, and refuses a second submit while it is sending', async () => {
    const user = userEvent.setup();
    const service = new SimulatedSourcingService({ simulation: { latencyMs: 80 } });
    const submit = vi.spyOn(service, 'submit');
    renderInApp(<SourcingForm prefill={{}} />, {
      sourcingService: service,
      initialDestination: { countryCode: 'LK', portId: 'LKHBA' },
    });
    const form = send().closest('form')!;
    expect(form.noValidate).toBe(true);
    await fillContact(user);
    await user.click(send());
    fireEvent.submit(form);
    await screen.findByRole('region', { name: /Sourcing request complete/ });
    expect(submit).toHaveBeenCalledTimes(1);
  });

  it('confirms the submitted wish and place when both change while the request is sending', async () => {
    const user = userEvent.setup();
    renderInApp(
      <>
        <SourcingForm prefill={{ make: 'Nissan', model: 'X-Trail' }} />
        <ShipToMombasa />
      </>,
      {
        sourcingService: new SimulatedSourcingService({ simulation: { latencyMs: 80 } }),
        initialDestination: { countryCode: 'LK', portId: null },
      },
    );
    await fillContact(user);
    await user.click(send());
    await user.type(screen.getByRole('textbox', { name: /^Model/ }), ' Hybrid');
    await user.click(screen.getByRole('button', { name: 'Ship to Mombasa' }));
    const confirmation = await screen.findByRole('region', { name: /Sourcing request complete/ });
    expect(confirmation).toHaveTextContent(/Nissan X-Trail\W+for delivery to Sri Lanka/);
    expect(confirmation).not.toHaveTextContent('Hybrid');
  });
});

describe('SourcingForm retry after a failed send', () => {
  it('validates again: an invalid year range is explained and not submitted, then a corrected retry succeeds', async () => {
    const user = userEvent.setup();
    const service = new SimulatedSourcingService({ simulation: { failures: 1 } });
    const submit = vi.spyOn(service, 'submit');
    renderInApp(<SourcingForm prefill={{}} />, {
      sourcingService: service,
      initialDestination: { countryCode: 'LK', portId: 'LKHBA' },
    });
    await user.type(screen.getByRole('textbox', { name: /Year from/ }), '2019');
    await fillContact(user);
    await user.click(send());
    await screen.findByText('Your request was not sent');
    const yearTo = screen.getByRole('textbox', { name: /Year to/ });
    await user.type(yearTo, '2016');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(submit).toHaveBeenCalledTimes(1);
    const link = screen.getByRole('link', { name: 'Year to must be the same as or later than year from' });
    expect(link.closest('[tabindex="-1"]')).toHaveFocus();
    expect(screen.queryByText('Your request was not sent')).not.toBeInTheDocument();
    await user.clear(yearTo);
    await user.type(yearTo, '2021');
    await user.click(send());
    expect(await screen.findByRole('heading', { name: /Sourcing request complete/ })).toBeInTheDocument();
    expect(submit).toHaveBeenCalledTimes(2);
  });
});
