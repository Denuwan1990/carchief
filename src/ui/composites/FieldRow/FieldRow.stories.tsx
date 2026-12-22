import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { Combobox } from '../Combobox';
import { Select } from '@/ui/primitives/Select';
import { TextField } from '@/ui/primitives/TextField';
import { FieldRow } from './FieldRow';

const countries = [
  { id: 'JP', label: 'Japan (+81)' },
  { id: 'KE', label: 'Kenya (+254)' },
  { id: 'LK', label: 'Sri Lanka (+94)' },
];

const meta = {
  title: 'Composites/FieldRow',
  component: FieldRow,
  tags: ['autodocs'],
  argTypes: { columns: { control: 'inline-radio', options: ['equal', 'narrow-wide'] } },
  args: {
    columns: 'narrow-wide',
    children: (
      <>
        <Combobox label="Phone country code" items={countries} emptyMessage="No match" toggleLabel="Show" />
        <TextField label="Phone number" description="Optional when we reply by email." type="tel" />
      </>
    ),
  },
  parameters: {
    docs: {
      description: {
        component: [
          'Two related fields side by side from 48em and stacked below. The fields share grid rows (CSS subgrid) for the label, hint, control and message, so the controls stay on one line in every state.',
          '',
          '**Use** for a short pair that is read as one answer: country code and number, make and model, year from and to. **Do not** use it to fit more unrelated fields on a page: one column is faster to complete.',
          '',
          '**Accessibility.** Layout only, no role. Reading and focus order follow the source order in both directions. Hints and errors keep their place next to their own field and stay linked to it.',
          '',
          '**Contract.** Children are library fields: TextField, Combobox, or Select with its label above the control.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof FieldRow>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Side by side the controls share one line and one height; stacked, the second is below the first. */
async function expectControlsAligned(canvasElement: HTMLElement) {
  const [first, second] = [...canvasElement.querySelectorAll('[data-field-part="control"]')].map((control) =>
    control.getBoundingClientRect(),
  );
  if (first === undefined || second === undefined) throw new Error('Two controls are expected.');
  if (window.matchMedia('(width >= 48em)').matches) {
    await expect(Math.abs(first.top - second.top)).toBeLessThanOrEqual(1);
    await expect(Math.abs(first.height - second.height)).toBeLessThanOrEqual(1);
  } else {
    await expect(second.top).toBeGreaterThan(first.bottom);
  }
  await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
}

/** Only one field has a hint: the other keeps its control on the same line. */
export const HintOnOneField: Story = {
  play: async ({ canvasElement }) => {
    await expectControlsAligned(canvasElement);
  },
};

export const ErrorOnOneField: Story = {
  args: {
    children: (
      <>
        <Combobox
          label="Phone country code"
          items={countries}
          emptyMessage="No match"
          toggleLabel="Show"
          errorMessage="Choose the country for your phone number"
        />
        <TextField label="Phone number" type="tel" defaultValue="712345678" />
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    await expectControlsAligned(canvasElement);
    await expect(within(canvasElement).getByRole('combobox')).toHaveAccessibleDescription(
      'Choose the country for your phone number',
    );
  },
};

export const ErrorsAndHint: Story = {
  args: {
    children: (
      <>
        <Combobox
          label="Phone country code"
          items={countries}
          emptyMessage="No match"
          toggleLabel="Show"
          isRequired
          errorMessage="Choose the country for your phone number"
        />
        <TextField
          label="WhatsApp number"
          description="Digits only, without the country code."
          type="tel"
          isRequired
          errorMessage="Enter your phone number"
        />
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    await expectControlsAligned(canvasElement);
  },
};

/** Labels, hints and errors that wrap, as longer languages do. */
export const LongText: Story = {
  args: {
    children: (
      <>
        <Combobox
          label="Indicatif téléphonique international du pays de votre numéro de contact"
          items={countries}
          emptyMessage="Aucun résultat"
          toggleLabel="Afficher"
          errorMessage="Choisissez le pays correspondant à votre numéro de téléphone avant de continuer"
        />
        <TextField label="Téléphone" description="Facultatif si nous répondons par e-mail." type="tel" />
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    await expectControlsAligned(canvasElement);
  },
};

export const EqualColumns: Story = {
  args: {
    columns: 'equal',
    children: (
      <>
        <Select
          label="Make"
          placeholder="Any make"
          options={[{ value: 'toyota', label: 'Toyota' }]}
          description="Leave empty for any make."
        />
        <TextField label="Model" />
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    await expectControlsAligned(canvasElement);
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    children: (
      <>
        <Combobox
          label="رمز الدولة للهاتف"
          items={[{ id: 'LK', label: 'سريلانكا (\u2066+94\u2069)' }]}
          emptyMessage="لا توجد نتائج"
          toggleLabel="عرض الدول"
        />
        <TextField
          label="رقم الهاتف"
          description="اختياري إذا كان الرد بالبريد الإلكتروني."
          type="tel"
          dir="ltr"
        />
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    await expectControlsAligned(canvasElement);
  },
};

export const Reflow320: Story = {
  globals: { viewport: { value: 'reflow320' } },
  play: async ({ canvasElement }) => {
    await expectControlsAligned(canvasElement);
  },
};
