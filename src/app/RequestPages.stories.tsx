import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import {
  LocalInventorySource,
  localReferenceData,
  RequestError,
  SimulatedQuoteService,
  type InventorySource,
  type QuoteService,
  type RequestErrorCode,
  type RequestField,
  type RequestMode,
} from '@/services';

import { AppProviders } from './AppProviders';
import { AppRoutes } from './AppRoutes';

interface PageArgs {
  readonly route: string;
  readonly quoteService?: QuoteService | undefined;
  readonly inventorySource?: InventorySource | undefined;
  /** Where the pages say that a request goes. The services stay simulated in every story. */
  readonly requestMode?: RequestMode | undefined;
}

/** A request or guide page on an in-memory route, with the app's providers and local simulated services. */
const referenceData = localReferenceData();

function Page({ route, quoteService, inventorySource, requestMode = 'local' }: PageArgs) {
  return (
    <MemoryRouter initialEntries={[route]}>
      <AppProviders
        referenceData={{ ...referenceData, requestMode }}
        quoteService={quoteService}
        inventorySource={inventorySource}
      >
        <AppRoutes />
      </AppProviders>
    </MemoryRouter>
  );
}

const meta = {
  title: 'Pages/Requests and guides',
  component: Page,
  args: { route: '/quote?stock=STK165047' },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The stock quote (J1), the general quote, Find a car for me (J2) and the buying guides. Requests go to local simulated services only: nothing is sent anywhere and details are not stored. Use the toolbar for Arabic (right to left), currency and motion.',
      },
    },
  },
} satisfies Meta<typeof Page>;

export default meta;
type Story = StoryObj<typeof meta>;

export const StockQuote: Story = {
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(await page.findByRole('heading', { level: 1, name: 'Request a quote' })).toBeInTheDocument();
    await expect(await page.findByRole('region', { name: 'Vehicle' })).toHaveTextContent('STK165047');
  },
};

export const ValidationErrors: Story = {
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await userEvent.click(await page.findByRole('button', { name: 'Send quote request' }));
    await expect(await page.findByRole('link', { name: 'Choose a destination country' })).toBeInTheDocument();
    await expect(page.getByRole('link', { name: 'Enter your full name' })).toBeInTheDocument();
  },
};

/** Text that is too long stays in the field, and every message says how to correct the value. */
export const FieldLimits: Story = {
  args: { route: '/quote' },
  globals: { viewport: { value: 'reflow320' } },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const find = (selector: string) => {
      const found = canvasElement.querySelector<HTMLElement>(selector);
      if (found === null) throw new Error(`${selector} is missing`);
      return found;
    };
    const field = (name: string) => find(`#quote-${name}`);
    await page.findByRole('heading', { level: 1 });
    for (const [name, text] of [
      ['name', 'a'.repeat(101)],
      ['phone', 'call me 123456 maybe'],
      ['message', 'a'.repeat(2001)],
    ] as const) {
      await userEvent.click(field(name));
      await userEvent.paste(text);
    }
    await userEvent.click(find('form button[type="submit"]'));
    for (const name of ['name', 'phone', 'message']) await expect(field(name)).toBeInvalid();
    await expect(field('message')).toHaveValue('a'.repeat(2001));
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};

export const ArabicFieldLimits: Story = {
  ...FieldLimits,
  globals: { ...FieldLimits.globals, locale: 'ar' },
};

/**
 * The calling code belongs to the visitor's phone, so it is separate from the
 * destination. Search by country name or by code; a code shared by several
 * countries lists them all, and the choice keeps the country, not only the code.
 */
export const CallingCodeSelection: Story = {
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const code = await page.findByRole('combobox', { name: /Phone country code/ });
    await userEvent.type(code, '+44');
    const list = await within(canvasElement.ownerDocument.body).findByRole('listbox');
    await expect(within(list).getByRole('option', { name: /Guernsey/ })).toBeInTheDocument();
    await userEvent.click(within(list).getByRole('option', { name: /United Kingdom/ }));
    await expect(code).toHaveDisplayValue(/United Kingdom/);
    await expect(page.getByRole('combobox', { name: /Destination country/ })).toHaveValue('');
  },
};

/**
 * What a visitor typed stays in memory while the page is open. "Clear draft"
 * removes it now, after a question, because it cannot be undone.
 */
export const ClearDraft: Story = {
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const clear = await page.findByRole('button', { name: 'Clear draft' });
    await expect(clear).toHaveAttribute('aria-disabled', 'true');
    await userEvent.type(page.getByRole('textbox', { name: /Full name/ }), 'Test Buyer');
    await userEvent.click(clear);
    const dialog = await within(canvasElement.ownerDocument.body).findByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Clear draft' }));
    await waitFor(() => expect(page.getByRole('textbox', { name: /Full name/ })).toHaveValue(''));
  },
};

/** A service that answers every request with one failure. */
const failing = (code: RequestErrorCode, fields?: readonly RequestField[]): QuoteService => ({
  submit: () => Promise.reject(new RequestError(code, 'A failure for this story.', fields)),
});

async function fillAndSend(canvasElement: HTMLElement) {
  const page = within(canvasElement);
  const find = (id: string) => {
    const found = canvasElement.querySelector<HTMLElement>(`#quote-${id}`);
    if (found === null) throw new Error(`${id} is missing`);
    return found;
  };
  await page.findByRole('region', { name: /Vehicle|المركبة/ });
  await userEvent.selectOptions(find('country'), 'LK');
  await userEvent.selectOptions(find('port'), 'LKHBA');
  await userEvent.type(find('name'), 'Test Buyer');
  await userEvent.type(find('email'), 'buyer@example.test');
  const submit = canvasElement.querySelector<HTMLElement>('form button[type="submit"]');
  if (submit === null) throw new Error('The submit button is missing');
  await userEvent.click(submit);
  return { page, find };
}

async function sendQuote(canvasElement: HTMLElement) {
  const { page, find } = await fillAndSend(canvasElement);
  const alert = await page.findByRole('alert');
  await expect(find('name')).toHaveValue('Test Buyer');
  // The answer is on screen where the visitor is, not only announced.
  await waitFor(() => {
    const { top, bottom } = alert.getBoundingClientRect();
    return expect(top >= 0 && bottom <= window.innerHeight).toBe(true);
  });
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  return alert;
}

export const SendFailure: Story = {
  args: { quoteService: new SimulatedQuoteService({ simulation: { failures: Infinity } }) },
  play: async ({ canvasElement }) => {
    const alert = await sendQuote(canvasElement);
    await expect(alert).toHaveTextContent('Your request was not sent');
    await expect(within(alert).getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  },
};

/** No usable answer: the request may have arrived, so the page does not say that it was not sent. */
export const SendUnconfirmed: Story = {
  args: { quoteService: failing('unconfirmed') },
  play: async ({ canvasElement }) => {
    await expect(await sendQuote(canvasElement)).toHaveTextContent(
      'We could not confirm that your request arrived',
    );
  },
};

export const SendTooOften: Story = {
  args: { quoteService: failing('rateLimited') },
  play: async ({ canvasElement }) => {
    await expect(await sendQuote(canvasElement)).toHaveTextContent('Too many requests');
  },
};

/** The vehicle went while the visitor was typing. Another try cannot help, so the next steps are links. */
export const VehicleGone: Story = {
  args: { quoteService: failing('vehicleNotAvailable') },
  play: async ({ canvasElement }) => {
    const alert = await sendQuote(canvasElement);
    await expect(within(alert).getByRole('link', { name: 'Find a similar car' })).toBeInTheDocument();
  },
};

/** The service refused two details. Each is marked until it changes. */
export const DetailsRefused: Story = {
  args: { quoteService: failing('invalidRequest', ['port', 'email']) },
  play: async ({ canvasElement }) => {
    const alert = await sendQuote(canvasElement);
    await expect(within(alert).getAllByRole('link')).toHaveLength(2);
    await expect(alert.parentElement).toHaveFocus();
  },
};

export const ArabicDetailsRefused: Story = {
  ...DetailsRefused,
  globals: { locale: 'ar', viewport: { value: 'reflow320' } },
};

/** A demonstration with a test server says so before and after sending, and never that nothing was sent. */
export const TestSystemConfirmation: Story = {
  args: { requestMode: 'testSystem' },
  globals: { viewport: { value: 'reflow320' } },
  play: async ({ canvasElement }) => {
    const { page } = await fillAndSend(canvasElement);
    await expect(await page.findByText(/a test server received this request/)).toBeVisible();
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};

/** What the live service would show. This story sends nothing; the wording needs approval before it is used. */
export const LiveConfirmation: Story = {
  args: {
    requestMode: 'live',
    quoteService: { submit: () => Promise.resolve({ reference: 'EXAMPLE-7K2M9X', isSimulated: false }) },
  },
  play: async ({ canvasElement }) => {
    const { page } = await fillAndSend(canvasElement);
    await expect(await page.findByRole('heading', { name: 'We received your request' })).toHaveFocus();
    await expect(page.queryByText(/Demonstration only/)).not.toBeInTheDocument();
  },
};

/** The vehicle could not be loaded. That never reads as an unknown stock ID, and a general quote stays possible. */
export const VehicleNotLoaded: Story = {
  args: {
    inventorySource: new LocalInventorySource({
      simulation: { failures: Infinity, failOperations: ['getByStockId'] },
    }),
  },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByRole('alert')).toHaveTextContent(
      'We could not load this vehicle',
    );
  },
};

export const ReservedVehicle: Story = { args: { route: '/quote?stock=CCD-104312' } };

export const GeneralQuote: Story = { args: { route: '/quote' } };

export const FindACar: Story = {
  args: { route: '/find-a-car?make=Toyota&model=Aqua&body=hatchback' },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await expect(
      await page.findByRole('heading', { level: 1, name: 'Find a car for me' }),
    ).toBeInTheDocument();
    await expect(page.getByRole('textbox', { name: 'Make' })).toHaveValue('Toyota');
  },
};

export const ImageCredits: Story = { args: { route: '/info/image-credits' } };

export const Guide: Story = { args: { route: '/guides/shipping' } };

export const ArabicQuote: Story = { globals: { locale: 'ar' } };

export const Reflow320: Story = {
  globals: { viewport: { value: 'reflow320' } },
  play: async ({ canvasElement }) => {
    await within(canvasElement).findByRole('heading', { level: 1 });
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
