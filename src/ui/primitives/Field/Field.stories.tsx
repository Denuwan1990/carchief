import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { FieldDescription, FieldError, FieldLabel } from './Field';

const meta = {
  title: 'Primitives/Field',
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: [
          'Shared field parts used by `TextField`, `Select` and `Checkbox`: `FieldLabel`, `FieldLegend`, `FieldDescription`, `FieldError`, the `useFieldIds()` hook and the `joinIds()` helper.',
          '',
          '**Use** them to build a new field type with the same label, hint and error pattern. **Do not use** them around an existing field primitive, which already renders its own parts.',
          '',
          '**Accessibility.** The label is a native `<label for>` (or `<legend>` for groups). Description and error are linked with `aria-describedby` in that order, and the control sets `aria-invalid` when an error shows. The error has a decorative alert icon, so it is never colour alone. The required asterisk is drawn in CSS with empty alternative text; `requiredLabel` adds hidden text such as "required" to the name when needed. Errors are not live regions: the form announces them, for example with an error summary.',
          '',
          '**Surfaces.** Inside `<Surface tone="dark">` the label, hint and error switch to on-dark colours.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Parts: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 8, maxInlineSize: 400 }}>
      <FieldLabel htmlFor="field-phone" isRequired requiredLabel="required">
        Phone number
      </FieldLabel>
      <FieldDescription id="field-phone-hint">Include the country code, for example +94.</FieldDescription>
      <input
        id="field-phone"
        type="tel"
        dir="ltr"
        autoComplete="tel"
        required
        aria-invalid="true"
        aria-describedby="field-phone-hint field-phone-error"
        style={{ minBlockSize: 44, paddingInline: 16 }}
      />
      <FieldError id="field-phone-error">Enter a phone number with a country code.</FieldError>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const input = within(canvasElement).getByRole('textbox', { name: 'Phone number required' });
    await expect(input).toHaveAccessibleDescription(
      'Include the country code, for example +94. Enter a phone number with a country code.',
    );
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  render: () => (
    <div style={{ display: 'grid', gap: 8, maxInlineSize: 400 }}>
      <FieldLabel htmlFor="field-phone-ar" isRequired requiredLabel="مطلوب">
        رقم الهاتف
      </FieldLabel>
      <FieldDescription id="field-phone-ar-hint">أدخل رمز الدولة، مثلًا +94.</FieldDescription>
      <input
        id="field-phone-ar"
        type="tel"
        dir="ltr"
        autoComplete="tel"
        required
        aria-invalid="true"
        aria-describedby="field-phone-ar-hint field-phone-ar-error"
        style={{ minBlockSize: 44, paddingInline: 16 }}
      />
      <FieldError id="field-phone-ar-error">أدخل رقم هاتف مع رمز الدولة.</FieldError>
    </div>
  ),
};

export const Reflow320: Story = {
  ...Parts,
  parameters: { viewport: { defaultViewport: 'reflow320' } },
};
