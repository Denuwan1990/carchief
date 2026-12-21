import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { Surface } from '../Surface';
import { TextField } from './TextField';

const meta = {
  title: 'Primitives/TextField',
  component: TextField,
  tags: ['autodocs'],
  args: { label: 'Full name', autoComplete: 'name', onChange: fn() },
  argTypes: {
    type: { control: 'select', options: ['text', 'email', 'tel', 'search', 'number', 'url'] },
    dir: { control: 'inline-radio', options: ['ltr', 'rtl', 'auto'] },
  },
  decorators: [
    (Story) => (
      <div style={{ maxInlineSize: 420 }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component: [
          'Text entry with a visible label, optional hint and visible error. Renders a native `<input>` or, with `multiline`, a native `<textarea>`, so autofill, mobile keyboards and screen readers behave natively.',
          '',
          '**Use** for names, email, phone, stock IDs, model codes and messages. **Do not use** for a choice from a known list (use `Select`) or for search with suggestions (use the search composite).',
          '',
          '**Accessibility.** The label is required and is the accessible name; a placeholder is only an example. `description` and `errorMessage` are linked through `aria-describedby`, and an error sets `aria-invalid` and shows a thicker red border, an icon and text. Pass `autoComplete` tokens (WCAG 1.3.5) and `inputMode` for the right keyboard. Use `dir="ltr"` for email, phone, URL and model code fields in right-to-left pages. Keyboard: Tab moves in and out; native editing keys apply.',
          '',
          '**States.** Controlled (`value` + `onChange`) or uncontrolled (`defaultValue`). Disabled and read-only use the native attributes; disabled styling uses the disabled tokens, never opacity.',
          '',
          '**Surfaces.** On `<Surface tone="dark">` the label, hint and error switch to on-dark colours; the input stays white.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof TextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const input = within(canvasElement).getByRole('textbox', { name: 'Full name' });
    await userEvent.tab();
    await expect(input).toHaveFocus();
    await userEvent.type(input, 'Nimal Perera');
    await expect(input).toHaveValue('Nimal Perera');
    await expect(args.onChange).toHaveBeenLastCalledWith('Nimal Perera');
  },
};

export const WithDescription: Story = {
  args: {
    label: 'Phone number',
    type: 'tel',
    autoComplete: 'tel',
    inputMode: 'tel',
    dir: 'ltr',
    description: 'Include the country code, for example +94.',
  },
};

export const Required: Story = {
  args: {
    label: 'Email address',
    type: 'email',
    autoComplete: 'email',
    isRequired: true,
    requiredLabel: 'required',
  },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole('textbox', { name: 'Email address required' }),
    ).toBeRequired();
  },
};

export const WithError: Story = {
  args: {
    label: 'Email address',
    type: 'email',
    autoComplete: 'email',
    dir: 'ltr',
    defaultValue: 'nimal.example.com',
    description: 'We reply within one working day.',
    errorMessage: 'Enter an email address in the format name@example.com.',
  },
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('textbox', { name: 'Email address' });
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription(
      'We reply within one working day. Enter an email address in the format name@example.com.',
    );
  },
};

export const Disabled: Story = {
  args: { label: 'Destination port', defaultValue: 'Hambantota', isDisabled: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('textbox')).toBeDisabled();
  },
};

export const ReadOnly: Story = {
  args: { label: 'Stock ID', defaultValue: 'STK165047', isReadOnly: true, dir: 'ltr' },
};

export const Multiline: Story = {
  args: {
    label: 'Message',
    multiline: true,
    rows: 5,
    autoComplete: 'off',
    description: 'Tell us about the 2024 Suzuki Swift Hybrid you are interested in.',
    maxLength: 1000,
  },
};

export const InputTypes: Story = {
  render: (args) => (
    <div style={{ display: 'grid', gap: 24 }}>
      <TextField {...args} label="Email address" type="email" autoComplete="email" dir="ltr" />
      <TextField {...args} label="Phone number" type="tel" autoComplete="tel" dir="ltr" />
      <TextField {...args} label="Search stock" type="search" autoComplete="off" placeholder="STK165047" />
      <TextField {...args} label="Year" type="number" autoComplete="off" inputMode="numeric" />
      <TextField {...args} label="Model code" autoComplete="off" dir="ltr" defaultValue="ZC33S" />
    </div>
  ),
};

export const LongLabel: Story = {
  args: {
    label: 'Name of the port or inland city where you would like the vehicle delivered',
    description: 'For example Hambantota, Colombo or Mombasa. We confirm availability before shipping.',
  },
};

export const OnDarkSurface: Story = {
  render: (args) => (
    <Surface tone="dark">
      <div style={{ display: 'grid', gap: 24, padding: 24 }}>
        <TextField {...args} description="As shown on your passport or ID." />
        <TextField
          {...args}
          label="Email address"
          type="email"
          autoComplete="email"
          errorMessage="Enter an email address in the format name@example.com."
        />
      </div>
    </Surface>
  ),
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  render: (args) => (
    <div style={{ display: 'grid', gap: 24 }}>
      <TextField {...args} label="الاسم الكامل" description="كما يظهر في جواز السفر." />
      <TextField
        {...args}
        label="البريد الإلكتروني"
        type="email"
        autoComplete="email"
        dir="ltr"
        defaultValue="nimal@example.com"
        errorMessage="أدخل عنوان بريد إلكتروني صالحاً."
      />
    </div>
  ),
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  args: {
    label: 'Delivery port or inland city',
    description: 'For example Hambantota, Colombo or Mombasa.',
    errorMessage: 'Enter the port or city where you want the vehicle delivered.',
  },
};
