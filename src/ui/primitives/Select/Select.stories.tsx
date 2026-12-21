import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { Surface } from '../Surface';
import { Select, type SelectOption } from './Select';

const ports: readonly SelectOption[] = [
  { value: 'colombo', label: 'Colombo, Sri Lanka' },
  { value: 'hambantota', label: 'Hambantota, Sri Lanka' },
  { value: 'mombasa', label: 'Mombasa, Kenya' },
  { value: 'durban', label: 'Durban, South Africa' },
];

const makes: readonly SelectOption[] = [
  { value: 'suzuki', label: 'Suzuki' },
  { value: 'toyota', label: 'Toyota' },
  { value: 'honda', label: 'Honda' },
  { value: 'nissan', label: 'Nissan' },
];

const meta = {
  title: 'Primitives/Select',
  component: Select,
  tags: ['autodocs'],
  args: { label: 'Destination port', options: ports, placeholder: 'Select a port', onChange: fn() },
  argTypes: { labelPlacement: { control: 'inline-radio', options: ['stacked', 'inline'] } },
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
          'Single choice from a short, known list. Renders a native `<select>`, so every device shows its own accessible picker and keyboard behaviour (arrow keys, type-ahead, Alt+Down or Space to open).',
          '',
          '**Use** for destination port, make, year or language. **Do not use** for long lists that need search (use a combobox composite) or for two or three options that fit on screen (use radio buttons or a segmented control).',
          '',
          '**Label placement.** `stacked` puts the label above the box. `inline` draws it inside the box for compact search panels; it is still the programmatic `<label for>`, and clicks pass through it to open the picker.',
          '',
          '**Accessibility.** The label names the control. `placeholder` adds a first option with an empty value (for example "Any make"); with `isRequired`, leaving it selected fails native validation. `description` and `errorMessage` are linked through `aria-describedby`, and an error sets `aria-invalid`. The chevron is decorative. Options can carry `lang` for a language picker. The focus ring is drawn on the whole box.',
          '',
          '**Surfaces.** On `<Surface tone="dark">` the stacked label, hint and error switch to on-dark colours; the box stays white.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const select = within(canvasElement).getByRole('combobox', { name: 'Destination port' });
    await userEvent.tab();
    await expect(select).toHaveFocus();
    await userEvent.selectOptions(select, 'hambantota');
    await expect(select).toHaveValue('hambantota');
    await expect(args.onChange).toHaveBeenCalledWith('hambantota');
  },
};

export const InlineLabel: Story = {
  args: { label: 'Make', options: makes, placeholder: 'Any make', labelPlacement: 'inline' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('combobox', { name: 'Make' })).toHaveValue('');
  },
};

export const WithDescription: Story = {
  args: { description: 'We ship to more than 40 ports worldwide.', defaultValue: 'mombasa' },
};

export const Required: Story = {
  args: { isRequired: true, requiredLabel: 'required', name: 'port' },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole('combobox', { name: 'Destination port required' }),
    ).toBeRequired();
  },
};

export const WithError: Story = {
  args: { errorMessage: 'Select a destination port.', isRequired: true },
  play: async ({ canvasElement }) => {
    const select = within(canvasElement).getByRole('combobox');
    await expect(select).toHaveAttribute('aria-invalid', 'true');
    await expect(select).toHaveAccessibleDescription('Select a destination port.');
  },
};

export const Disabled: Story = {
  args: { isDisabled: true, defaultValue: 'colombo' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('combobox')).toBeDisabled();
  },
};

export const DisabledOption: Story = {
  args: {
    options: [
      ...ports,
      { value: 'chittagong', label: 'Chittagong, Bangladesh (temporarily unavailable)', isDisabled: true },
    ],
  },
};

export const LanguagePicker: Story = {
  args: {
    label: 'Language',
    placeholder: undefined,
    defaultValue: 'en',
    options: [
      { value: 'en', label: 'English', lang: 'en' },
      { value: 'fr', label: 'Français', lang: 'fr' },
      { value: 'ar', label: 'العربية', lang: 'ar' },
    ],
  },
};

export const LongLabel: Story = {
  args: {
    label: 'Port or inland container depot where you want to collect the vehicle',
    labelPlacement: 'inline',
    options: [
      { value: 'hambantota', label: 'Hambantota International Port, Southern Province, Sri Lanka' },
      ...ports,
    ],
    placeholder: undefined,
  },
};

export const OnDarkSurface: Story = {
  render: (args) => (
    <Surface tone="dark">
      <div style={{ display: 'grid', gap: 24, padding: 24 }}>
        <Select {...args} description="We ship to more than 40 ports worldwide." />
        <Select {...args} label="Make" options={makes} placeholder="Any make" labelPlacement="inline" />
        <Select {...args} errorMessage="Select a destination port." />
      </div>
    </Surface>
  ),
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    label: 'ميناء الوصول',
    placeholder: 'اختر ميناء',
    options: [
      { value: 'colombo', label: 'كولومبو' },
      { value: 'hambantota', label: 'هامبانتوتا' },
      { value: 'mombasa', label: 'مومباسا' },
    ],
  },
  render: (args) => (
    <div style={{ display: 'grid', gap: 24 }}>
      <Select {...args} description="نشحن إلى أكثر من 40 ميناء حول العالم." />
      <Select {...args} labelPlacement="inline" errorMessage="اختر ميناء الوصول." />
    </div>
  ),
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  render: (args) => (
    <div style={{ display: 'grid', gap: 24 }}>
      <Select {...args} />
      <Select {...args} label="Make" options={makes} placeholder="Any make" labelPlacement="inline" />
    </div>
  ),
};
