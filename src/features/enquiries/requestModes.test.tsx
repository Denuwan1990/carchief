import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import type { InterfaceLanguage } from '@/i18n';
import { localReferenceData, type RequestConfirmation, type RequestMode } from '@/services';
import { renderInApp } from '@/test/renderApp';

import { QuoteJourney } from './QuoteJourney';
import { SourcingForm } from './SourcingForm';

const forms = [
  { name: 'quote', ui: <QuoteJourney stock="STK165047" />, sent: 'Quote request complete (demonstration)' },
  { name: 'sourcing', ui: <SourcingForm prefill={{}} />, sent: 'Sourcing request complete (demonstration)' },
] as const;

const beforeLocal = 'This is a demonstration. No request will be sent.';
const beforeTest = 'This demonstration sends your request to a test server. Use invented details.';
const afterLocal = 'Demonstration only: nothing was sent to CarChief and your details were not stored.';
const afterTest = 'Demonstration only: a test server received this request. CarChief did not.';

const submitButton = () => {
  const button = document.querySelector<HTMLElement>('form button[type="submit"]');
  if (button === null) throw new Error('The submit button is missing');
  return button;
};

describe.each(forms)('the $name page', ({ ui, sent }) => {
  async function open(requestMode: RequestMode, isSimulated: boolean, language: InterfaceLanguage = 'en') {
    const service = {
      submit: (): Promise<RequestConfirmation> => Promise.resolve({ reference: 'REF-7K2M9X', isSimulated }),
    };
    renderInApp(ui, {
      language,
      referenceData: { ...localReferenceData(), requestMode },
      quoteService: service,
      sourcingService: service,
      initialDestination: { countryCode: 'LK', portId: 'LKHBA' },
    });
    await screen.findAllByRole('textbox');
  }

  async function send() {
    const user = userEvent.setup();
    await user.type(screen.getByRole('textbox', { name: /Full name/ }), 'Test Buyer');
    await user.type(screen.getByRole('textbox', { name: /Email address/ }), 'buyer@example.com');
    await user.click(submitButton());
    return screen.findByRole('region', { name: /request/ });
  }

  it.each([
    ['local', beforeLocal, afterLocal],
    ['testSystem', beforeTest, afterTest],
  ] as const)('in %s mode says where a request goes, before and after', async (mode, before, after) => {
    await open(mode, true);
    expect(submitButton()).toHaveAccessibleDescription(before);
    const confirmation = await send();
    expect(screen.getByRole('heading', { name: sent })).toHaveFocus();
    expect(confirmation).toHaveTextContent(after);
    expect(confirmation).toHaveTextContent('Demonstration reference REF-7K2M9X');
    expect(confirmation).toHaveTextContent('In the live service, CarChief would');
  });

  it('in testSystem mode never says that nothing is sent', async () => {
    await open('testSystem', true);
    expect(document.body).not.toHaveTextContent(/no request will be sent/i);
    await send();
    expect(document.body).not.toHaveTextContent(/nothing (was|is) sent|not stored/i);
  });

  it('in live mode confirms a received request without the words of a demonstration', async () => {
    await open('live', false);
    expect(submitButton()).not.toHaveAccessibleDescription();
    expect(document.body).not.toHaveTextContent(/This (is a )?demonstration/i);
    const confirmation = await send();
    expect(screen.getByRole('heading', { name: 'We received your request' })).toHaveFocus();
    expect(confirmation).toHaveTextContent('Reference REF-7K2M9X');
    expect(confirmation).toHaveTextContent(/CarChief will (reply|look)/);
    expect(confirmation).toHaveTextContent('Hambantota, Sri Lanka');
    expect(confirmation).not.toHaveTextContent(/demonstration|live service/i);
  });

  it.each([
    ['local', false, afterLocal],
    ['testSystem', false, afterTest],
    ['live', true, afterTest],
  ] as const)(
    'never says that CarChief received it when the mode is %s and isSimulated is %s',
    async (mode, isSimulated, note) => {
      await open(mode, isSimulated);
      const confirmation = await send();
      expect(confirmation).not.toHaveTextContent('We received your request');
      expect(confirmation).toHaveTextContent(note);
    },
  );

  it.each([
    ['fr', /serveur de test/],
    ['ar', /خادم اختبار/],
  ] as const)('names the test server in %s', async (language, text) => {
    await open('testSystem', true, language);
    expect(submitButton()).toHaveAccessibleDescription(text);
  });
});
