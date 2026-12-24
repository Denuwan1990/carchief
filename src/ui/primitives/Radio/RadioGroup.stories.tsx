import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, userEvent, within } from 'storybook/test';

import { RadioGroup, type RadioGroupProps } from './RadioGroup';

const options = [
  { value: 'email', label: 'Email' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'phone', label: 'Phone call' },
];

function Controlled(props: Partial<RadioGroupProps>) {
  const [value, setValue] = useState(props.value ?? 'email');
  return (
    <RadioGroup
      label="How should we reply?"
      name="reply"
      options={options}
      orientation="row"
      {...props}
      value={value}
      onChange={setValue}
    />
  );
}

const meta = {
  title: 'Primitives/RadioGroup',
  component: Controlled,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          'A single choice from a short list, built from native radio buttons in a `fieldset` with a `legend`.',
          '',
          '**Use** for two to five visible options. **Do not** use it for long lists (use Select) or for on and off settings (use Checkbox).',
          '',
          '**Keyboard.** Tab reaches the group; the arrow keys move and select. Errors are linked to the group with `aria-describedby`.',
          '',
          '**Required.** `isRequired` marks the legend and sets `required` on every native radio. Use it in a form with `noValidate` that shows its own errors.',
          '',
          '**Responsive.** `row` options wrap onto new lines on narrow screens.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Controlled>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('radio', { name: 'WhatsApp' }));
    await expect(canvas.getByRole('radio', { name: 'WhatsApp' })).toBeChecked();
    await expect(canvas.getByRole('group', { name: 'How should we reply?' })).toBeInTheDocument();
  },
};

export const WithError: Story = {
  args: { errorMessage: 'Choose how we should reply', isRequired: true, requiredLabel: 'required' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('group', { name: /How should we reply\?.*required/ })).toBeInTheDocument();
    for (const radio of canvas.getAllByRole('radio')) await expect(radio).toBeRequired();
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    label: 'كيف تفضّل أن نرد عليك؟',
    options: [
      { value: 'email', label: 'البريد الإلكتروني' },
      { value: 'whatsapp', label: 'واتساب' },
      { value: 'phone', label: 'مكالمة هاتفية' },
    ],
  },
};

export const Reflow320: Story = {
  globals: { viewport: { value: 'reflow320' } },
  play: async () => {
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
