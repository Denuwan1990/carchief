import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Button } from '@/ui/primitives/Button';
import { Dialog } from './Dialog';

function TriggeredDialog(props: { readonly isDismissable?: boolean; readonly variant?: 'modal' | 'drawer' }) {
  return (
    <>
      <button type="button">Background action</button>
      <Dialog
        title="Request a shipping estimate"
        closeLabel="Close"
        description="We reply within one working day."
        trigger={<Button>Get a quote</Button>}
        footer={<Button variant="secondary">Send request</Button>}
        {...props}
      >
        <label htmlFor="port">Destination port</label>
        <input id="port" defaultValue="Hambantota" />
      </Dialog>
    </>
  );
}

describe('Dialog', () => {
  it('opens from its trigger as a modal dialog named by its title', async () => {
    const user = userEvent.setup();
    render(<TriggeredDialog />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Get a quote' }));
    const dialog = screen.getByRole('dialog', { name: 'Request a shipping estimate' });
    expect(dialog).toHaveAccessibleDescription('We reply within one working day.');
    expect(within(dialog).getByRole('heading', { name: 'Request a shipping estimate' })).toBeInTheDocument();
  });

  it('moves focus inside and keeps Tab and Shift+Tab within the dialog', async () => {
    const user = userEvent.setup();
    render(<TriggeredDialog />);
    await user.click(screen.getByRole('button', { name: 'Get a quote' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    for (let index = 0; index < 6; index += 1) {
      await user.tab();
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
    for (let index = 0; index < 6; index += 1) {
      await user.tab({ shift: true });
      expect(dialog).toContainElement(document.activeElement as HTMLElement);
    }
  });

  it('hides the background from assistive technology while open', async () => {
    const user = userEvent.setup();
    render(<TriggeredDialog />);
    expect(screen.getByRole('button', { name: 'Background action' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Get a quote' }));
    expect(screen.queryByRole('button', { name: 'Background action' })).not.toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Background action' })).toBeInTheDocument();
  });

  it('closes on Escape and returns focus to the trigger', async () => {
    const user = userEvent.setup();
    render(<TriggeredDialog />);
    const trigger = screen.getByRole('button', { name: 'Get a quote' });
    await user.click(trigger);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // React Aria restores focus on the next animation frame after the overlay unmounts.
    await waitFor(() => {
      expect(trigger).toHaveFocus();
    });
  });

  it('closes with the close button and returns focus to the trigger', async () => {
    const user = userEvent.setup();
    render(<TriggeredDialog />);
    const trigger = screen.getByRole('button', { name: 'Get a quote' });
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // React Aria restores focus on the next animation frame after the overlay unmounts.
    await waitFor(() => {
      expect(trigger).toHaveFocus();
    });
  });

  it('ignores Escape when it is not dismissable', async () => {
    const user = userEvent.setup();
    render(<TriggeredDialog isDismissable={false} />);
    await user.click(screen.getByRole('button', { name: 'Get a quote' }));
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('passes a close function to render-function children', async () => {
    const user = userEvent.setup();
    render(
      <Dialog title="Remove vehicle" closeLabel="Close" trigger={<Button>Remove</Button>}>
        {(close) => (
          <Button variant="secondary" onPress={close}>
            Keep vehicle
          </Button>
        )}
      </Dialog>,
    );
    await user.click(screen.getByRole('button', { name: 'Remove' }));
    await user.click(screen.getByRole('button', { name: 'Keep vehicle' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('supports controlled use without a trigger and reports open changes', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <Dialog title="Filters" closeLabel="Close" variant="drawer" isOpen onOpenChange={onOpenChange}>
        Body type
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Filters' });
    expect(dialog.closest('[data-variant]')).toHaveAttribute('data-variant', 'drawer');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    // Controlled: it stays open until the owner changes isOpen.
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    rerender(
      <Dialog title="Filters" closeLabel="Close" variant="drawer" isOpen={false} onOpenChange={onOpenChange}>
        Body type
      </Dialog>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('works as a controlled dialog opened by an application button', async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [isOpen, setOpen] = useState(false);
      return (
        <>
          <Button
            onPress={() => {
              setOpen(true);
            }}
          >
            Filters
          </Button>
          <Dialog title="Filters" closeLabel="Close" isOpen={isOpen} onOpenChange={setOpen}>
            Body type
          </Dialog>
        </>
      );
    }
    render(<Controlled />);
    const opener = screen.getByRole('button', { name: 'Filters' });
    await user.click(opener);
    expect(screen.getByRole('dialog', { name: 'Filters' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(opener).toHaveFocus();
    });
  });

  it('opens by default when uncontrolled with defaultOpen', () => {
    render(
      <Dialog title="Welcome" closeLabel="Close" defaultOpen size="sm">
        Choose your language
      </Dialog>,
    );
    const dialog = screen.getByRole('dialog', { name: 'Welcome' });
    expect(dialog.closest('[data-size]')).toHaveAttribute('data-size', 'sm');
  });
});
