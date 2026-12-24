import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { expect, fn, screen, userEvent, waitFor, within } from 'storybook/test';

import { Button } from '@/ui/primitives/Button';
import { Dialog } from './Dialog';

const meta = {
  title: 'Composites/Dialog',
  component: Dialog,
  tags: ['autodocs'],
  args: {
    title: 'Request a shipping estimate',
    closeLabel: 'Close',
    description: 'We reply within one working day with a landed cost estimate.',
    trigger: <Button>Get a quote</Button>,
    onOpenChange: fn(),
    children: (
      <p>
        Shipping the 2024 Suzuki Swift Hybrid (STK165047) from Japan to Hambantota usually takes four to six
        weeks.
      </p>
    ),
    footer: (close: () => void) => (
      <>
        <Button variant="text" onPress={close}>
          Cancel
        </Button>
        <Button onPress={close}>Send request</Button>
      </>
    ),
  },
  argTypes: {
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    variant: { control: 'inline-radio', options: ['modal', 'drawer'] },
  },
  parameters: {
    docs: {
      description: {
        component: [
          'A modal dialog or side drawer built on React Aria `DialogTrigger`, `ModalOverlay`, `Modal` and `Dialog`. The `title` is the visible heading and names the dialog; `description` becomes its accessible description.',
          '',
          '**Use** a dialog for a short, focused task that must be finished or cancelled before returning to the page (a quote request, a confirmation). Use the `drawer` variant for supporting panels such as search filters. **Do not** use a dialog for content that could live on the page, for nested dialogs, or for messages that need no decision (use `Alert` or a toast).',
          '',
          '**Keyboard**',
          '',
          '| Key | Action |',
          '| --- | --- |',
          '| Enter or Space on the trigger | Opens the dialog and moves focus inside it |',
          '| Tab / Shift+Tab | Moves between focusable elements; focus never leaves the dialog |',
          '| Escape | Closes the dialog (unless `isDismissable` is false) and returns focus to the trigger |',
          '',
          '**Accessibility.** React Aria moves focus to the dialog when it opens, contains Tab and Shift+Tab, hides the rest of the page from assistive technology and restores focus to the element that opened it. The close button needs `closeLabel`. When the body overflows it becomes a focusable, named region so keyboard users can scroll it. Animations are removed under reduced motion.',
          '',
          '**Responsive.** Below 48em both variants fill the screen. From 48em the modal is centred (`sm` 25rem, `md` 35rem, `lg` 50rem) and the drawer is a full-height side panel at the inline end, which is the left side in Arabic. While a message is shown at the bottom of the screen, a drawer and a phone dialog end above it, and the message stays usable.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Modal: Story = {
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', { name: 'Get a quote' });
    await userEvent.click(trigger);
    const dialog = await screen.findByRole('dialog', { name: 'Request a shipping estimate' });
    await expect(dialog).toContainElement(document.activeElement as HTMLElement);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

export const Small: Story = {
  args: {
    size: 'sm',
    title: 'Remove from shortlist?',
    description: undefined,
    trigger: <Button variant="secondary">Remove vehicle</Button>,
    children: <p>The 2021 Toyota Land Cruiser Prado TX will be removed from your shortlist.</p>,
    footer: (close: () => void) => (
      <>
        <Button variant="text" onPress={close}>
          Keep vehicle
        </Button>
        <Button onPress={close}>Remove</Button>
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Remove vehicle' }));
    const dialog = await screen.findByRole('dialog', { name: 'Remove from shortlist?' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Keep vehicle' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  },
};

export const Large: Story = {
  args: { size: 'lg' },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Get a quote' }));
    const dialog = await screen.findByRole('dialog');
    await expect(dialog.closest('[data-size]')).toHaveAttribute('data-size', 'lg');
  },
};

const filterContent = (
  <fieldset style={{ border: 0, padding: 0, display: 'grid', gap: 8 }}>
    <legend>Body type</legend>
    {['Hatchback', 'SUV', 'Sedan', 'Van'].map((type) => (
      <label key={type} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="checkbox" name="body-type" value={type} />
        {type}
      </label>
    ))}
  </fieldset>
);

export const Drawer: Story = {
  args: {
    variant: 'drawer',
    title: 'Filters',
    description: undefined,
    trigger: <Button variant="secondary">Filters</Button>,
    children: filterContent,
    footer: (close: () => void) => (
      <>
        <Button variant="text" onPress={close}>
          Clear all
        </Button>
        <Button onPress={close}>Show 24 vehicles</Button>
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    const trigger = within(canvasElement).getByRole('button', { name: 'Filters' });
    await userEvent.click(trigger);
    const dialog = await screen.findByRole('dialog', { name: 'Filters' });
    await expect(dialog.closest('[data-variant]')).toHaveAttribute('data-variant', 'drawer');
    for (let step = 0; step < 8; step += 1) {
      await userEvent.tab();
      await expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(trigger).toHaveFocus());
  },
};

export const LongScrollingContent: Story = {
  args: {
    title: 'Import terms for Sri Lanka',
    description: 'Summary of the steps between purchase and delivery to Colombo or Hambantota.',
    children: (
      <>
        {[
          'Reservation and deposit',
          'Export inspection in Japan',
          'Shipping from Yokohama',
          'Arrival at Colombo or Hambantota',
          'Customs clearance',
          'Registration',
          'Delivery',
        ].map((step) => (
          <section key={step} style={{ marginBlockEnd: 16 }}>
            <h3>{step}</h3>
            <p>
              Each step has its own documents and timing. CarChief shares the bill of lading, export
              certificate and inspection report as soon as they are issued, so you can prepare customs
              clearance in advance. Typical transit to Hambantota is four to six weeks, and to Mombasa,
              Durban, Jebel Ali or Chattogram five to eight weeks depending on the sailing schedule.
            </p>
          </section>
        ))}
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Get a quote' }));
    const dialog = await screen.findByRole('dialog');
    // A scrolling body becomes a focusable, named region for keyboard scrolling.
    const body = await within(dialog).findByRole('region', { name: 'Import terms for Sri Lanka' });
    await expect(body).toHaveAttribute('tabindex', '0');
  },
};

function ControlledDemo() {
  const [isOpen, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="secondary"
        onPress={() => {
          setOpen(true);
        }}
      >
        Change destination port
      </Button>
      <Dialog
        title="Destination port"
        closeLabel="Close"
        isOpen={isOpen}
        onOpenChange={setOpen}
        footer={
          <Button
            onPress={() => {
              setOpen(false);
            }}
          >
            Save port
          </Button>
        }
      >
        <label htmlFor="port-select">Port</label>{' '}
        <select id="port-select" defaultValue="Hambantota">
          {['Colombo', 'Hambantota', 'Mombasa', 'Durban', 'Jebel Ali', 'Chattogram'].map((port) => (
            <option key={port}>{port}</option>
          ))}
        </select>
      </Dialog>
    </>
  );
}

export const Controlled: Story = {
  render: () => <ControlledDemo />,
  play: async ({ canvasElement }) => {
    const opener = within(canvasElement).getByRole('button', { name: 'Change destination port' });
    await userEvent.click(opener);
    const dialog = await screen.findByRole('dialog', { name: 'Destination port' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save port' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(opener).toHaveFocus());
  },
};

export const NotDismissable: Story = {
  args: {
    isDismissable: false,
    title: 'Confirm your reservation',
    description: 'Escape and backdrop clicks do not close this dialog; choose an action.',
    trigger: <Button>Reserve STK165047</Button>,
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Reserve STK165047' }));
    await screen.findByRole('dialog');
    await userEvent.keyboard('{Escape}');
    await expect(screen.getByRole('dialog')).toBeInTheDocument();
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    variant: 'drawer',
    title: 'عوامل التصفية',
    closeLabel: 'إغلاق',
    description: undefined,
    trigger: <Button variant="secondary">عوامل التصفية</Button>,
    children: <p>اختر نوع الهيكل وميناء الوصول، مثل هامبانتوتا أو كولومبو.</p>,
    footer: (close: () => void) => <Button onPress={close}>عرض 24 مركبة</Button>,
  },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'عوامل التصفية' }));
    const dialog = await screen.findByRole('dialog', { name: 'عوامل التصفية' });
    await expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    await expect(within(dialog).getByRole('button', { name: 'إغلاق' })).toBeInTheDocument();
  },
};

export const Reflow320: Story = {
  globals: { viewport: { value: 'reflow320' } },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Get a quote' }));
    const dialog = await screen.findByRole('dialog');
    // Visible once the entry animation has finished.
    await waitFor(() => expect(dialog).toBeVisible());
  },
};
