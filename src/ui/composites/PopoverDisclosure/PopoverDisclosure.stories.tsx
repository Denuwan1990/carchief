import type { Meta, StoryObj } from '@storybook/react-vite';
import { Globe } from 'lucide-react';
import { expect, fn, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/ui/primitives/Button';
import { Surface } from '@/ui/primitives/Surface';
import { PopoverDisclosure } from './PopoverDisclosure';

/** Story links stay on the page: a real navigation would unload the test frame. */
const stayHere = (event: { preventDefault: () => void }) => {
  event.preventDefault();
};

const vehicleLinks = (
  <ul style={{ display: 'grid', gap: 4, padding: 0, listStyle: 'none' }}>
    {['Cars from Japan', 'Cars from the United Kingdom', 'Cars from Thailand', 'All vehicles'].map((text) => (
      <li key={text}>
        <a href="#vehicles" onClick={stayHere} style={{ display: 'block', padding: '10px 8px' }}>
          {text}
        </a>
      </li>
    ))}
  </ul>
);

const meta = {
  title: 'Composites/PopoverDisclosure',
  component: PopoverDisclosure,
  tags: ['autodocs'],
  args: {
    label: 'Vehicles',
    children: vehicleLinks,
    onOpenChange: fn(),
  },
  argTypes: {
    align: { control: 'inline-radio', options: ['start', 'end'] },
    tone: { control: 'inline-radio', options: ['light', 'dark'] },
    hideLabelBelow: { control: 'inline-radio', options: [undefined, 'md', 'xl'] },
  },
  decorators: [
    (Story) => (
      <div style={{ minBlockSize: '18rem' }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component: [
          'A non-modal disclosure: a button that shows and hides a panel below it. Use it for header navigation groups and small settings panels such as language and currency. It is **not** an ARIA menu, so the panel holds ordinary links and form controls in the normal tab order.',
          '',
          '**Use** for a short list of links or two or three settings. **Do not** use it for actions that need a decision (use `Dialog`) or for long forms.',
          '',
          '**Keyboard**',
          '',
          '| Key | Action |',
          '| --- | --- |',
          '| Enter or Space on the trigger | Opens or closes the panel; focus stays on the trigger |',
          '| Tab | Moves into the panel, then on to the rest of the page; leaving the panel closes it |',
          '| Escape | Closes the panel and returns focus to the trigger |',
          '',
          '**Accessibility.** The trigger is a native button with `aria-expanded` and `aria-controls`. A pointer press outside, focus leaving, or a click on a link inside closes the panel. Give `panelLabel` when the panel is a settings group rather than a list of links; it becomes a named region. `hideLabelBelow` hides the text visually on small screens and keeps it as the accessible name, so pair it with an `icon`.',
          '',
          '**Responsive.** The panel is at most `min(22rem, 100vi - 2 × page margin)` wide. Use `align="end"` for triggers near the inline end of the header, which is the left side in Arabic.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof PopoverDisclosure>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NavigationMenu: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Vehicles' });
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(canvas.getByRole('link', { name: 'Cars from Japan' })).toBeVisible();
    await userEvent.tab();
    await expect(canvas.getByRole('link', { name: 'Cars from Japan' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect(trigger).toHaveFocus();
    await expect(args.onOpenChange).toHaveBeenLastCalledWith(false);
  },
};

export const SettingsPanel: Story = {
  args: {
    label: 'English · USD',
    icon: Globe,
    hideLabelBelow: 'md',
    align: 'start',
    panelLabel: 'Language and currency',
    children: (close: () => void) => (
      <div style={{ display: 'grid', gap: 12, padding: 8 }}>
        <label style={{ display: 'grid', gap: 4 }}>
          Language
          <select defaultValue="en">
            <option value="en">English</option>
            <option value="fr">Français</option>
            <option value="ar">العربية</option>
          </select>
        </label>
        <label style={{ display: 'grid', gap: 4 }}>
          Currency
          <select defaultValue="USD">
            <option>USD</option>
            <option>LKR</option>
            <option>JPY</option>
          </select>
        </label>
        <Button size="sm" onPress={close}>
          Apply
        </Button>
      </div>
    ),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'English · USD' });
    await userEvent.click(trigger);
    const panel = canvas.getByRole('region', { name: 'Language and currency' });
    await expect(panel).toBeVisible();
    await userEvent.click(within(panel).getByRole('button', { name: 'Apply' }));
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  },
};

export const AlignEnd: Story = {
  args: { label: 'Help', align: 'end' },
  decorators: [
    (Story) => (
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Help' }));
    const panel = canvasElement.querySelector('[data-align="end"]');
    await expect(panel).toBeVisible();
    // Clicking outside closes it.
    await userEvent.click(canvasElement);
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Help' })).toHaveAttribute('aria-expanded', 'false'),
    );
  },
};

export const OnDarkSurface: Story = {
  args: { tone: 'dark' },
  decorators: [
    (Story) => (
      <Surface tone="dark">
        <div style={{ padding: 16, minBlockSize: '18rem' }}>
          <Story />
        </div>
      </Surface>
    ),
  ],
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', { name: 'Vehicles' });
    await expect(trigger).toHaveAttribute('data-tone', 'dark');
    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    label: 'المركبات',
    children: (
      <ul style={{ display: 'grid', gap: 4, padding: 0, listStyle: 'none' }}>
        {['سيارات من اليابان', 'سيارات من المملكة المتحدة', 'جميع المركبات'].map((text) => (
          <li key={text}>
            <a href="#vehicles" onClick={stayHere} style={{ display: 'block', padding: '10px 8px' }}>
              {text}
            </a>
          </li>
        ))}
      </ul>
    ),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'المركبات' }));
    await expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    await userEvent.click(canvas.getByRole('link', { name: 'جميع المركبات' }));
    await expect(canvas.getByRole('button', { name: 'المركبات' })).toHaveAttribute('aria-expanded', 'false');
  },
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Vehicles' }));
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
