import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';

import { ErrorSummary, type ErrorSummaryProps } from './ErrorSummary';

const fieldStyle = { display: 'grid', gap: 4, marginBlockStart: 16 } as const;

/** A small quote form so the error links have real fields to move focus to. */
function QuoteForm(props: ErrorSummaryProps & { readonly labels: readonly [string, string, string] }) {
  const { labels, ...summary } = props;
  return (
    <form noValidate style={{ maxInlineSize: 480 }}>
      <ErrorSummary {...summary} />
      <div style={fieldStyle}>
        <label htmlFor="full-name">{labels[0]}</label>
        <input id="full-name" aria-invalid="true" />
      </div>
      <div style={fieldStyle}>
        <label htmlFor="email">{labels[1]}</label>
        <input id="email" type="email" aria-invalid="true" defaultValue="buyer@example" />
      </div>
      <div style={fieldStyle}>
        <label htmlFor="destination-port">{labels[2]}</label>
        <select id="destination-port" aria-invalid="true" defaultValue="">
          <option value="" />
          <option>Colombo</option>
          <option>Hambantota</option>
          <option>Mombasa</option>
        </select>
      </div>
    </form>
  );
}

const meta = {
  title: 'Composites/ErrorSummary',
  component: ErrorSummary,
  tags: ['autodocs'],
  args: {
    title: 'There is a problem',
    errors: [
      { fieldId: 'full-name', message: 'Enter your full name' },
      { fieldId: 'email', message: 'Enter an email address in the correct format, like name@example.com' },
      { fieldId: 'destination-port', message: 'Choose a destination port' },
    ],
  },
  argTypes: {
    headingLevel: { control: 'inline-radio', options: [2, 3, 4] },
  },
  render: (args) => <QuoteForm {...args} labels={['Full name', 'Email address', 'Destination port']} />,
  parameters: {
    docs: {
      description: {
        component: [
          'Lists every form error at the top of the form after a failed submit (the GOV.UK error summary pattern). Each error is a link to its field.',
          '',
          '**Use** on submit for forms with more than one field, together with an error message next to each field using the same wording. **Do not** show it before the visitor submits, and do not use it for load failures (use `ErrorState`).',
          '',
          '**Keyboard**',
          '',
          '| Key | Action |',
          '| --- | --- |',
          '| Tab | Moves through the error links |',
          '| Enter on a link | Moves focus to that field |',
          '',
          '**Accessibility.** When it appears with errors, focus moves to the summary (it has `tabindex="-1"`) so screen readers read the heading and the list; set `focusOnMount` to false only when focus is managed elsewhere. Focus moves only when the summary appears, never on later re-renders. The content is also inside `role="alert"`. Links prevent the default jump and focus the field directly. The error colour is paired with an icon, a heading and a thick border.',
          '',
          '**Responsive.** Fills the form width; long messages wrap at 320 px.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof ErrorSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const AfterSubmit: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const heading = canvas.getByRole('heading', { level: 2, name: 'There is a problem' });
    await expect(heading.closest('[tabindex="-1"]')).toHaveFocus();
    await userEvent.click(canvas.getByRole('link', { name: 'Choose a destination port' }));
    await expect(canvas.getByLabelText('Destination port')).toHaveFocus();
  },
};

export const WithoutFocusMove: Story = {
  args: { focusOnMount: false, errors: [{ fieldId: 'full-name', message: 'Enter your full name' }] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByRole('link', { name: 'Enter your full name' });
    await expect(link.closest('[tabindex="-1"]')).not.toHaveFocus();
    link.focus();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByLabelText('Full name')).toHaveFocus();
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    title: 'هناك مشكلة',
    errors: [
      { fieldId: 'full-name', message: 'أدخل اسمك الكامل' },
      { fieldId: 'destination-port', message: 'اختر ميناء الوصول' },
    ],
  },
  render: (args) => <QuoteForm {...args} labels={['الاسم الكامل', 'البريد الإلكتروني', 'ميناء الوصول']} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('link', { name: 'اختر ميناء الوصول' }));
    await expect(canvas.getByLabelText('ميناء الوصول')).toHaveFocus();
  },
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
};
