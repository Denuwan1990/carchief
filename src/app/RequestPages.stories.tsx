import type { Meta, StoryObj } from '@storybook/react-vite';
import { MemoryRouter } from 'react-router';
import { expect, userEvent, waitFor, within } from 'storybook/test';

import { SimulatedQuoteService, type QuoteService } from '@/services';

import { AppProviders } from './AppProviders';
import { AppRoutes } from './AppRoutes';

interface PageArgs {
  readonly route: string;
  readonly quoteService?: QuoteService | undefined;
}

/** A request or guide page on an in-memory route, with the app's providers and local simulated services. */
function Page({ route, quoteService }: PageArgs) {
  return (
    <MemoryRouter initialEntries={[route]}>
      <AppProviders quoteService={quoteService}>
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

export const SendFailure: Story = {
  args: { quoteService: new SimulatedQuoteService({ simulation: { failures: Infinity } }) },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    await userEvent.selectOptions(await page.findByRole('combobox', { name: /Destination country/ }), 'LK');
    await userEvent.selectOptions(page.getByRole('combobox', { name: /Port of arrival/ }), 'LKHBA');
    await userEvent.type(page.getByRole('textbox', { name: /Full name/ }), 'Test Buyer');
    await userEvent.type(page.getByRole('textbox', { name: /Email address/ }), 'buyer@example.test');
    await userEvent.click(page.getByRole('button', { name: 'Send quote request' }));
    await waitFor(() => expect(page.getByText('Your request was not sent')).toBeVisible());
    await expect(page.getByRole('textbox', { name: /Full name/ })).toHaveValue('Test Buyer');
    await expect(page.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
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
