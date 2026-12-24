import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Globe } from 'lucide-react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { PopoverDisclosure } from './PopoverDisclosure';

function NavMenu(props: { readonly onOpenChange?: (isOpen: boolean) => void }) {
  return (
    <>
      <PopoverDisclosure label="Vehicles" {...props}>
        <ul>
          <li>
            <a href="#japan">Cars from Japan</a>
          </li>
          <li>
            <a href="#uk">Cars from the UK</a>
          </li>
        </ul>
      </PopoverDisclosure>
      <button type="button">After</button>
    </>
  );
}

describe('PopoverDisclosure', () => {
  it('is a button that toggles aria-expanded and controls its panel', async () => {
    const user = userEvent.setup();
    render(<NavMenu />);
    const trigger = screen.getByRole('button', { name: 'Vehicles' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveAttribute('type', 'button');
    const panel = document.getElementById(trigger.getAttribute('aria-controls') ?? '');
    expect(panel).not.toBeNull();
    expect(panel).not.toBeVisible();
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(panel).toBeVisible();
    // Opening does not move focus.
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes on Escape and returns focus to the trigger', async () => {
    const user = userEvent.setup();
    render(<NavMenu />);
    const trigger = screen.getByRole('button', { name: 'Vehicles' });
    await user.click(trigger);
    await user.tab();
    expect(screen.getByRole('link', { name: 'Cars from Japan' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
  });

  it('closes on a pointer press outside', async () => {
    const user = userEvent.setup();
    render(<NavMenu />);
    const trigger = screen.getByRole('button', { name: 'Vehicles' });
    await user.click(trigger);
    await user.click(document.body);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('stays open on a pointer press inside the panel', async () => {
    const user = userEvent.setup();
    render(<NavMenu />);
    const trigger = screen.getByRole('button', { name: 'Vehicles' });
    await user.click(trigger);
    await user.pointer({ keys: '[MouseLeft]', target: screen.getAllByRole('listitem')[0]! });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });

  it('closes when focus moves outside', async () => {
    const user = userEvent.setup();
    render(<NavMenu />);
    const trigger = screen.getByRole('button', { name: 'Vehicles' });
    await user.click(trigger);
    await user.tab();
    await user.tab();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await user.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes when a link inside is activated', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<NavMenu onOpenChange={onOpenChange} />);
    const trigger = screen.getByRole('button', { name: 'Vehicles' });
    await user.click(trigger);
    fireEvent.click(screen.getByRole('link', { name: 'Cars from the UK' }));
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('closes when the browser goes Back or Forward', async () => {
    const user = userEvent.setup();
    render(<NavMenu />);
    const trigger = screen.getByRole('button', { name: 'Vehicles' });
    await user.click(trigger);
    fireEvent.popState(window);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
  });

  it('passes a close function to render-function children', async () => {
    const user = userEvent.setup();
    render(
      <PopoverDisclosure label="Language and currency" panelLabel="Language and currency settings">
        {(close) => (
          <button type="button" onClick={close}>
            Apply
          </button>
        )}
      </PopoverDisclosure>,
    );
    const trigger = screen.getByRole('button', { name: 'Language and currency' });
    await user.click(trigger);
    expect(screen.getByRole('region', { name: 'Language and currency settings' })).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Apply' }));
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('returns focus to the trigger when a control inside closes the panel', async () => {
    const user = userEvent.setup();
    render(
      <PopoverDisclosure label="Destination">
        {(close) => (
          <button type="button" onClick={close}>
            Done
          </button>
        )}
      </PopoverDisclosure>,
    );
    const trigger = screen.getByRole('button', { name: 'Destination' });
    await user.click(trigger);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Done' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
  });

  it('keeps a visually hidden label as the accessible name and accepts an override', () => {
    render(
      <>
        <PopoverDisclosure label="English" icon={Globe} hideLabelBelow="md">
          Panel
        </PopoverDisclosure>
        <PopoverDisclosure label="USD" accessibleName="USD, change currency">
          Panel
        </PopoverDisclosure>
      </>,
    );
    expect(screen.getByRole('button', { name: 'English' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'USD, change currency' })).toBeInTheDocument();
  });

  it('supports controlled use', async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [isOpen, setOpen] = useState(true);
      return (
        <>
          <PopoverDisclosure label="Vehicles" isOpen={isOpen} onOpenChange={setOpen}>
            Panel
          </PopoverDisclosure>
          <output>{isOpen ? 'open' : 'closed'}</output>
        </>
      );
    }
    render(<Controlled />);
    const trigger = screen.getByRole('button', { name: 'Vehicles' });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await user.click(trigger);
    expect(screen.getByRole('status')).toHaveTextContent('closed');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });
});
