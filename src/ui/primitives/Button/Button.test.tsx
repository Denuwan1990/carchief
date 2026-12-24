import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ArrowRight } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';

import { Button } from './Button';

describe('Button', () => {
  it('renders a native button named by its visible label', () => {
    render(<Button>Search vehicles</Button>);
    const button = screen.getByRole('button', { name: 'Search vehicles' });
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('type', 'button');
  });

  it('calls onPress for pointer and keyboard activation', async () => {
    const user = userEvent.setup();
    const onPress = vi.fn();
    render(<Button onPress={onPress}>Compare now</Button>);
    const button = screen.getByRole('button');
    await user.click(button);
    button.focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onPress).toHaveBeenCalledTimes(3);
  });

  it('exposes variant and size as data attributes for styling', () => {
    render(
      <Button variant="secondary" size="lg">
        Find a car for me
      </Button>,
    );
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('data-variant', 'secondary');
    expect(button).toHaveAttribute('data-size', 'lg');
  });

  it('blocks presses while pending, stays focusable and adds the pending label to its name', async () => {
    const user = userEvent.setup();
    const onPress = vi.fn();
    render(
      <Button isPending pendingLabel="Sending" onPress={onPress}>
        Send request
      </Button>,
    );
    const button = screen.getByRole('button', { name: /Send request/ });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).not.toBeDisabled();
    expect(button).toHaveAccessibleName('Send request Sending');
    await user.click(button);
    expect(onPress).not.toHaveBeenCalled();
    button.focus();
    expect(button).toHaveFocus();
  });

  it('announces the pending label once and leaves nothing behind when the button goes away', async () => {
    const button = (isPending: boolean) => (
      <Button type="submit" isPending={isPending} pendingLabel="Sending">
        Send request
      </Button>
    );
    const { rerender, unmount } = render(button(false));
    screen.getByRole('button').focus();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    rerender(button(true));
    expect(screen.getByRole('status')).toHaveTextContent('Sending');
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    unmount();
    await Promise.resolve();
    expect(document.querySelectorAll('[aria-live] [role="img"]')).toHaveLength(0);
  });

  it('is disabled natively when isDisabled is set', () => {
    render(<Button isDisabled>Search vehicles</Button>);
    expect(screen.getByRole('button')).toBeDisabled();
  });

  it.each([
    ['action', undefined],
    ['toggle', false],
  ] as const)(
    'stays focusable, is exposed as unavailable and ignores presses when unavailable (%s)',
    async (_kind, isPressed) => {
      const onPress = vi.fn();
      render(
        <Button isUnavailable isPressed={isPressed} onPress={onPress}>
          Compare
        </Button>,
      );
      const button = screen.getByRole('button', { name: 'Compare' });
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).not.toHaveAttribute('disabled');
      button.focus();
      expect(button).toHaveFocus();
      await userEvent.click(button);
      await userEvent.keyboard('{Enter}');
      expect(onPress).not.toHaveBeenCalled();
    },
  );

  it('exposes a pressed state for toggle use', () => {
    render(<Button isPressed>Compare</Button>);
    expect(screen.getByRole('button', { name: 'Compare' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('accepts an accessible name that extends the visible label', () => {
    render(
      <Button accessibleName="Compare 2021 Toyota Sienta G, CCD-104501" isPressed={false}>
        Compare
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Compare 2021 Toyota Sienta G, CCD-104501' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('renders icons as decorative so they never change the name', () => {
    render(<Button endIcon={ArrowRight}>Next</Button>);
    expect(screen.getByRole('button')).toHaveAccessibleName('Next');
  });

  it('submits forms when type is submit', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        <Button type="submit">Send</Button>
      </form>,
    );
    await user.click(screen.getByRole('button'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  describe('in a form, while it is unavailable or pending', () => {
    const blocked = [
      ['unavailable', { isUnavailable: true }],
      ['pending', { isPending: true, pendingLabel: 'Sending' }],
    ] as const;

    function renderForm(state: (typeof blocked)[number][1], fields: readonly string[]) {
      const onSubmit = vi.fn();
      render(
        <form
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          {fields.map((field) => (
            <input key={field} aria-label={field} />
          ))}
          <Button type="submit" {...state}>
            Send
          </Button>
        </form>,
      );
      return onSubmit;
    }

    it.each(blocked)(
      'does not submit by pointer, Enter or Space on the button (%s)',
      async (_name, state) => {
        const user = userEvent.setup();
        const onSubmit = renderForm(state, ['Name', 'Email']);
        const button = screen.getByRole('button', { name: /^Send/ });
        await user.click(button);
        expect(button).toHaveFocus();
        await user.keyboard('{Enter}');
        await user.keyboard(' ');
        expect(onSubmit).not.toHaveBeenCalled();
      },
    );

    it.each(blocked)('does not submit by Enter in a field of a longer form (%s)', async (_name, state) => {
      const user = userEvent.setup();
      const onSubmit = renderForm(state, ['Name', 'Email']);
      await user.type(screen.getByRole('textbox', { name: 'Name' }), 'Wanjiru{Enter}');
      expect(onSubmit).not.toHaveBeenCalled();
    });

    /*
     * The limit of the promise. HTML submits a form with a single text field on
     * Enter even when it has no submit button, so no button can prevent it: the
     * form's own handler has to check. This test records that limit.
     */
    it.each(blocked)(
      'cannot stop Enter in the only field of a form, so the form must check (%s)',
      async (_name, state) => {
        const user = userEvent.setup();
        const onSubmit = renderForm(state, ['Email']);
        await user.type(screen.getByRole('textbox', { name: 'Email' }), 'wanjiru@example.com{Enter}');
        expect(onSubmit).toHaveBeenCalledTimes(1);
      },
    );
  });
});
