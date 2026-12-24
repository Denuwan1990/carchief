import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArrowRight, Search } from 'lucide-react';
import { useState } from 'react';
import { expect, fn, userEvent, within } from 'storybook/test';

import { Surface } from '../Surface';
import { TextField } from '../TextField';
import { Button } from './Button';

const meta = {
  title: 'Primitives/Button',
  component: Button,
  tags: ['autodocs'],
  args: { children: 'Search vehicles', onPress: fn() },
  argTypes: {
    variant: { control: 'inline-radio', options: ['primary', 'secondary', 'outline', 'text'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
  },
  parameters: {
    docs: {
      description: {
        component: [
          'The action button. Renders a native `<button>` through React Aria, so pointer, touch and keyboard (Enter and Space) behave the same everywhere.',
          '',
          '**Use** `primary` once per view for the main action, `secondary` for supporting actions, `outline` on photography or dark bands, `text` for low-emphasis actions such as "Clear all". Navigation that changes the URL is a link, not a button.',
          '',
          '**Accessibility.** The visible label is the name. `accessibleName` may extend it but must start with the visible text (WCAG 2.5.3). `isPending` keeps focus, blocks repeat presses (no double submit) and adds `pendingLabel` to the name. `isPressed` turns it into a toggle with `aria-pressed`. `isDisabled` removes the button from the tab order; `isUnavailable` keeps it focusable with `aria-disabled="true"`, ignores presses, submits nothing and needs `describedBy` to explain why. Both use the disabled tokens, never opacity.',
          '',
          '**Surfaces.** Inside `<Surface tone="dark">` the secondary, outline and text variants switch to their on-dark tokens automatically.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Search vehicles' });
    await userEvent.click(button);
    await userEvent.keyboard('{Enter}');
    await expect(args.onPress).toHaveBeenCalledTimes(2);
  },
};

export const Variants: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
      <Button {...args} variant="primary">
        Search vehicles
      </Button>
      <Button {...args} variant="secondary">
        Find a car for me
      </Button>
      <Button {...args} variant="outline">
        View all stock
      </Button>
      <Button {...args} variant="text">
        Clear all
      </Button>
    </div>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
      <Button {...args} size="sm">
        Small
      </Button>
      <Button {...args} size="md">
        Medium
      </Button>
      <Button {...args} size="lg">
        Large
      </Button>
    </div>
  ),
};

export const WithIcons: Story = {
  args: { startIcon: Search, children: 'Search vehicles' },
  render: (args) => (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
      <Button {...args} />
      <Button onPress={args.onPress} endIcon={ArrowRight} variant="secondary">
        How importing works
      </Button>
    </div>
  ),
};

export const Pending: Story = {
  args: { isPending: true, pendingLabel: 'Sending', children: 'Send request' },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole('button');
    await expect(button).toHaveAccessibleName('Send request Sending');
    await userEvent.click(button);
    await expect(args.onPress).not.toHaveBeenCalled();
  },
};

export const Disabled: Story = {
  args: { isDisabled: true },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button')).toBeDisabled();
  },
};

export const Unavailable: Story = {
  render: () => (
    <div style={{ display: 'grid', gap: 8 }}>
      <Button variant="outline" isUnavailable describedBy="unavailable-reason">
        Compare
      </Button>
      <p id="unavailable-reason">Comparison is full (3 of 3). Remove a vehicle to add another.</p>
    </div>
  ),
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: 'Compare' });
    button.focus();
    await expect(button).toHaveFocus();
    await expect(button).toHaveAttribute('aria-disabled', 'true');
    await expect(button).toHaveAccessibleDescription(
      'Comparison is full (3 of 3). Remove a vehicle to add another.',
    );
  },
};

export const UnavailableInAForm: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'An unavailable or pending submit button submits nothing by pointer or keyboard. A form with a single text field still submits on Enter in that field, with or without a submit button, so the `onSubmit` handler checks the same condition, as it does here.',
      },
    },
  },
  render: function FormWithUnavailableButton() {
    const [email, setEmail] = useState('');
    const [submits, setSubmits] = useState(0);
    const isReady = email.includes('@');
    return (
      <form
        noValidate
        style={{ display: 'grid', gap: 12, justifyItems: 'start' }}
        onSubmit={(event) => {
          event.preventDefault();
          if (isReady) setSubmits((count) => count + 1);
        }}
      >
        <TextField label="Email" type="email" value={email} onChange={setEmail} />
        <Button type="submit" isUnavailable={!isReady} describedBy="submit-reason">
          Send
        </Button>
        <p id="submit-reason">Enter an email address to send the form.</p>
        <p role="status">{`Sent ${String(submits)} times`}</p>
      </form>
    );
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button', { name: 'Send' });
    const field = canvas.getByRole('textbox', { name: 'Email' });
    await userEvent.click(button);
    await userEvent.keyboard('{Enter}');
    await userEvent.type(field, 'wanjiru{Enter}');
    await expect(canvas.getByRole('status')).toHaveTextContent('Sent 0 times');
    await userEvent.type(field, '@example.com');
    await expect(button).not.toHaveAttribute('aria-disabled');
    await userEvent.click(button);
    await expect(canvas.getByRole('status')).toHaveTextContent('Sent 1 times');
  },
};

export const Toggle: Story = {
  args: { children: 'Compare', isPressed: true, accessibleName: 'Compare 2021 Toyota Sienta G, CCD-104501' },
  play: async ({ canvasElement }) => {
    const button = within(canvasElement).getByRole('button', { name: /^Compare/ });
    await expect(button).toHaveAttribute('aria-pressed', 'true');
  },
};

export const LongLabel: Story = {
  args: { children: 'Request a shipping estimate to Hambantota, Sri Lanka' },
  globals: { viewport: { value: 'reflow320' } },
  render: (args) => (
    <div style={{ maxInlineSize: 280 }}>
      <Button {...args} fullWidth />
    </div>
  ),
};

export const OnDarkSurface: Story = {
  render: (args) => (
    <Surface tone="dark">
      <div style={{ padding: 24, display: 'flex', flexWrap: 'wrap', gap: 16 }}>
        <Button {...args} variant="primary">
          Get a free quote
        </Button>
        <Button {...args} variant="secondary">
          Find a car for me
        </Button>
        <Button {...args} variant="outline">
          View premium stock
        </Button>
        <Button {...args} variant="text">
          Clear all
        </Button>
      </div>
    </Surface>
  ),
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: { children: 'البحث عن المركبات', startIcon: Search },
  render: (args) => (
    <div style={{ display: 'flex', gap: 16 }}>
      <Button {...args} />
      <Button onPress={args.onPress} endIcon={ArrowRight} variant="secondary">
        كيف يعمل الاستيراد
      </Button>
    </div>
  ),
};
