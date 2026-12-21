import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { Surface } from '../Surface';
import { Checkbox } from './Checkbox';
import { CheckboxGroup } from './CheckboxGroup';

const meta = {
  title: 'Primitives/Checkbox',
  component: Checkbox,
  tags: ['autodocs'],
  args: { children: 'Hybrid', name: 'fuel', value: 'hybrid', onChange: fn() },
  parameters: {
    docs: {
      description: {
        component: [
          'Independent on/off choice. A native `<input type="checkbox">` stays in place (visually hidden over the box, still focusable), and a custom box mirrors its state, so keyboard, forms and screen readers behave natively. `CheckboxGroup` wraps related checkboxes in a native `<fieldset>` named by its `<legend>`.',
          '',
          '**Use** for filters that allow several values (fuel type, body type) and for consent. **Do not use** for a single choice from a list (use `Select` or radio buttons) or for an action that applies immediately (use a switch or button).',
          '',
          '**Accessibility.** The box and the label text are wrapped in one `<label>`, so the whole row (at least 44 px tall) is the target. Space toggles. The focus ring is drawn on the box when the input has keyboard focus. `isIndeterminate` sets the native mixed state. A checkbox description is linked through `aria-describedby`; group descriptions and errors are linked to the fieldset. Errors show an icon and text, never colour alone. Disabled styling uses the disabled tokens, never opacity.',
          '',
          '**Layout.** `CheckboxGroup columns={2}` uses two columns from 768 px and one column on phones.',
          '',
          '**Surfaces.** On `<Surface tone="dark">` the label turns white and a checked box turns white with a navy tick.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const checkbox = within(canvasElement).getByRole('checkbox', { name: 'Hybrid' });
    await userEvent.tab();
    await expect(checkbox).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(checkbox).toBeChecked();
    await userEvent.click(within(canvasElement).getByText('Hybrid'));
    await expect(checkbox).not.toBeChecked();
    await expect(args.onChange).toHaveBeenLastCalledWith(false);
  },
};

export const Checked: Story = {
  args: { defaultSelected: true, children: 'Right-hand drive' },
};

export const Indeterminate: Story = {
  args: { isIndeterminate: true, children: 'All body types' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('checkbox')).toBePartiallyChecked();
  },
};

export const WithDescription: Story = {
  args: {
    children: 'Email me new arrivals that match this search',
    description: 'One email a week. You can unsubscribe at any time.',
    name: 'alerts',
    value: 'yes',
  },
};

export const Disabled: Story = {
  render: (args) => (
    <div style={{ display: 'grid' }}>
      <Checkbox {...args} isDisabled>
        Electric (no stock yet)
      </Checkbox>
      <Checkbox {...args} isDisabled defaultSelected>
        Petrol
      </Checkbox>
    </div>
  ),
  play: async ({ canvasElement }) => {
    for (const checkbox of within(canvasElement).getAllByRole('checkbox')) {
      await expect(checkbox).toBeDisabled();
    }
  },
};

export const Group: Story = {
  render: (args) => (
    <CheckboxGroup label="Fuel type" description="Choose one or more." columns={2}>
      <Checkbox {...args} value="petrol">
        Petrol
      </Checkbox>
      <Checkbox {...args} value="diesel">
        Diesel
      </Checkbox>
      <Checkbox {...args} value="hybrid" defaultSelected>
        Hybrid
      </Checkbox>
      <Checkbox {...args} value="electric">
        Electric
      </Checkbox>
    </CheckboxGroup>
  ),
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Fuel type' });
    await expect(group).toHaveAccessibleDescription('Choose one or more.');
  },
};

export const GroupWithError: Story = {
  render: (args) => (
    <CheckboxGroup
      label="Body type"
      isRequired
      requiredLabel="required"
      errorMessage="Select at least one body type."
    >
      <Checkbox {...args} name="body" value="hatchback">
        Hatchback
      </Checkbox>
      <Checkbox {...args} name="body" value="sedan">
        Sedan
      </Checkbox>
      <Checkbox {...args} name="body" value="suv">
        SUV
      </Checkbox>
    </CheckboxGroup>
  ),
  play: async ({ canvasElement }) => {
    const group = within(canvasElement).getByRole('group', { name: 'Body type required' });
    await expect(group).toHaveAccessibleDescription('Select at least one body type.');
  },
};

export const InvalidConsent: Story = {
  render: (args) => (
    <div>
      <Checkbox {...args} name="consent" value="yes" isRequired isInvalid describedBy="consent-error">
        I agree to be contacted about STK165047, 2024 Suzuki Swift Hybrid
      </Checkbox>
      <p id="consent-error" style={{ color: 'var(--cc-color-status-error-text)' }}>
        Tick the box to agree before you send the request.
      </p>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const checkbox = within(canvasElement).getByRole('checkbox');
    await expect(checkbox).toHaveAttribute('aria-invalid', 'true');
    await expect(checkbox).toHaveAccessibleDescription('Tick the box to agree before you send the request.');
  },
};

export const LongLabel: Story = {
  args: {
    children:
      'Include vehicles that are reserved by another buyer but may become available again before shipping to Hambantota',
  },
  render: (args) => (
    <div style={{ maxInlineSize: 320 }}>
      <Checkbox {...args} />
    </div>
  ),
};

export const OnDarkSurface: Story = {
  render: (args) => (
    <Surface tone="dark">
      <div style={{ padding: 24 }}>
        <CheckboxGroup label="Fuel type" description="Choose one or more.">
          <Checkbox {...args} value="petrol">
            Petrol
          </Checkbox>
          <Checkbox {...args} value="hybrid" defaultSelected>
            Hybrid
          </Checkbox>
          <Checkbox {...args} value="electric" isDisabled>
            Electric
          </Checkbox>
        </CheckboxGroup>
      </div>
    </Surface>
  ),
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  render: (args) => (
    <CheckboxGroup label="نوع الوقود" description="اختر نوعاً واحداً أو أكثر." columns={2}>
      <Checkbox {...args} value="petrol">
        بنزين
      </Checkbox>
      <Checkbox {...args} value="diesel">
        ديزل
      </Checkbox>
      <Checkbox {...args} value="hybrid" defaultSelected description="مثل سوزوكي سويفت الهجينة 2024">
        هجين
      </Checkbox>
    </CheckboxGroup>
  ),
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  render: (args) => (
    <CheckboxGroup label="Body type" columns={2} errorMessage="Select at least one body type.">
      <Checkbox {...args} value="hatchback">
        Hatchback
      </Checkbox>
      <Checkbox {...args} value="station-wagon">
        Station wagon
      </Checkbox>
      <Checkbox {...args} value="minivan" description="Seven or eight seats, for example Toyota Sienta.">
        Minivan
      </Checkbox>
    </CheckboxGroup>
  ),
};
