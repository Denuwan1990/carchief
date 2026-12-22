import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Combobox, type ComboboxItem } from './Combobox';

const stock: readonly ComboboxItem[] = [
  { id: 'STK165047', label: 'STK165047', description: '2024 Suzuki Swift Hybrid' },
  { id: 'STK165112', label: 'STK165112', description: '2021 Toyota Land Cruiser Prado TX' },
  { id: 'STK164980', label: 'STK164980', description: '2019 Honda Vezel Hybrid Z' },
];

const makes: readonly ComboboxItem[] = [
  { id: 'suzuki', label: 'Suzuki' },
  { id: 'toyota', label: 'Toyota' },
  { id: 'toyota-prado', label: 'Toyota Land Cruiser Prado' },
  { id: 'honda', label: 'Honda' },
];

const required = {
  label: 'Make or model',
  emptyMessage: 'No matching makes or models',
  toggleLabel: 'Show suggestions',
} as const;

describe('Combobox', () => {
  it('renders a labelled combobox with a description', () => {
    render(<Combobox {...required} items={makes} description="For example Toyota Prado" />);
    const input = screen.getByRole('combobox', { name: 'Make or model' });
    expect(input).toHaveAccessibleDescription('For example Toyota Prado');
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('filters the options while typing', async () => {
    const user = userEvent.setup();
    render(<Combobox {...required} items={makes} />);
    await user.type(screen.getByRole('combobox'), 'toy');
    const listbox = screen.getByRole('listbox');
    const options = within(listbox).getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual(['Toyota', 'Toyota Land Cruiser Prado']);
  });

  it('shows the empty message when nothing matches', async () => {
    const user = userEvent.setup();
    render(<Combobox {...required} items={makes} />);
    await user.type(screen.getByRole('combobox'), 'zzz');
    const listbox = screen.getByRole('listbox');
    expect(listbox).toHaveTextContent('No matching makes or models');
    expect(listbox).toHaveAttribute('data-empty', 'true');
    // React Aria wraps the empty message in a single option so the listbox stays valid; no vehicle option remains.
    const options = within(listbox).getAllByRole('option');
    expect(options).toHaveLength(1);
    expect(options[0]).toHaveTextContent('No matching makes or models');
  });

  it('opens with ArrowDown, moves through options and selects with Enter', async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    render(
      <Combobox
        {...required}
        label="Stock ID"
        toggleLabel="Show stock suggestions"
        items={stock}
        onSelectionChange={onSelectionChange}
      />,
    );
    const input = screen.getByRole('combobox', { name: 'Stock ID' });
    await user.click(input);
    await user.keyboard('{ArrowDown}');
    expect(input).toHaveAttribute('aria-expanded', 'true');
    const options = screen.getAllByRole('option');
    expect(input).toHaveAttribute('aria-activedescendant', options[0]!.id);
    await user.keyboard('{ArrowDown}');
    expect(input).toHaveAttribute('aria-activedescendant', options[1]!.id);
    // The option name includes the visible description, so speech matches what is shown (WCAG 2.5.3).
    expect(options[1]).toHaveAccessibleName('STK165112 2021 Toyota Land Cruiser Prado TX');
    await user.keyboard('{Enter}');
    expect(onSelectionChange).toHaveBeenLastCalledWith('STK165112');
    expect(input).toHaveValue('STK165112');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('opens from the toggle button, which is named but not a tab stop', async () => {
    const user = userEvent.setup();
    render(<Combobox {...required} items={makes} />);
    const toggle = screen.getByRole('button', { name: /Show suggestions/ });
    expect(toggle).toHaveAttribute('tabindex', '-1');
    await user.click(toggle);
    expect(screen.getAllByRole('option')).toHaveLength(4);
  });

  it('closes on the first Escape and clears the field on the second', async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    render(
      <Combobox
        {...required}
        items={makes}
        defaultSelectedKey="suzuki"
        onSelectionChange={onSelectionChange}
      />,
    );
    const input = screen.getByRole('combobox');
    expect(input).toHaveValue('Suzuki');
    await user.click(input);
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('listbox')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(input).toHaveValue('Suzuki');
    await user.keyboard('{Escape}');
    expect(input).toHaveValue('');
    expect(onSelectionChange).toHaveBeenLastCalledWith(null);
  });

  describe('Enter in a form', () => {
    function setup(props: { allowsCustomValue?: boolean } = {}) {
      const onSubmit = vi.fn((event: { preventDefault: () => void }) => {
        event.preventDefault();
      });
      const onSelectionChange = vi.fn();
      render(
        <form onSubmit={onSubmit}>
          <Combobox {...required} items={makes} onSelectionChange={onSelectionChange} {...props} />
          <button type="submit">Search</button>
        </form>,
      );
      return { onSubmit, onSelectionChange, input: screen.getByRole('combobox') };
    }

    it.each([['toyota'], ['zzz']])('submits the typed text %j once and closes the list', async (typed) => {
      const user = userEvent.setup();
      const { onSubmit, onSelectionChange, input } = setup({ allowsCustomValue: true });
      await user.type(input, typed);
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      await user.keyboard('{Enter}');
      expect(onSubmit).toHaveBeenCalledOnce();
      expect(input).toHaveValue(typed);
      expect(input).toHaveAttribute('aria-expanded', 'false');
      expect(onSelectionChange).not.toHaveBeenCalledWith(expect.any(String));
    });

    it('chooses the highlighted option and does not submit', async () => {
      const user = userEvent.setup();
      const { onSubmit, onSelectionChange, input } = setup({ allowsCustomValue: true });
      await user.type(input, 'suz');
      await user.keyboard('{ArrowDown}{Enter}');
      expect(onSubmit).not.toHaveBeenCalled();
      expect(onSelectionChange).toHaveBeenLastCalledWith('suzuki');
      expect(input).toHaveValue('Suzuki');
    });

    it('does not submit unfinished text where an option must be chosen', async () => {
      const user = userEvent.setup();
      const { onSubmit, input } = setup();
      await user.type(input, 'suz');
      await user.keyboard('{Enter}');
      expect(onSubmit).not.toHaveBeenCalled();
    });
  });

  it('lets Home and End move the caret within the input', async () => {
    const user = userEvent.setup();
    render(<Combobox {...required} items={makes} allowsCustomValue />);
    const input = screen.getByRole('combobox');
    await user.type(input, 'Prado');
    expect(input).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{ArrowDown}');
    expect(input).toHaveAttribute('aria-activedescendant');
    await user.keyboard('{Home}');
    // Focus returns from the list to the input and the caret moves to the start.
    expect(input).not.toHaveAttribute('aria-activedescendant');
    await user.keyboard('Toyota ');
    expect(input).toHaveValue('Toyota Prado');
    await user.keyboard('{End} TX');
    expect(input).toHaveValue('Toyota Prado TX');
  });

  it('supports a controlled input value', async () => {
    const user = userEvent.setup();
    const changes: string[] = [];
    function Controlled() {
      const [value, setValue] = useState('STK16');
      return (
        <Combobox
          {...required}
          label="Stock ID"
          items={stock}
          inputValue={value}
          onInputChange={(next) => {
            changes.push(next);
            setValue(next.toUpperCase());
          }}
        />
      );
    }
    render(<Controlled />);
    const input = screen.getByRole('combobox', { name: 'Stock ID' });
    expect(input).toHaveValue('STK16');
    await user.type(input, '5');
    expect(changes.at(-1)).toBe('STK165');
    expect(input).toHaveValue('STK165');
  });

  it('supports a controlled selection', async () => {
    const user = userEvent.setup();
    const onSelectionChange = vi.fn();
    render(
      <Combobox {...required} items={makes} selectedKey="honda" onSelectionChange={onSelectionChange} />,
    );
    const input = screen.getByRole('combobox');
    expect(input).toHaveValue('Honda');
    await user.click(screen.getByRole('button', { name: /Show suggestions/ }));
    await user.click(screen.getByRole('option', { name: 'Toyota' }));
    expect(onSelectionChange).toHaveBeenCalledWith('toyota');
  });

  it('marks the field invalid with a visible error message', () => {
    render(<Combobox {...required} items={makes} isRequired errorMessage="Choose a make or model" />);
    const input = screen.getByRole('combobox');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toBeRequired();
    expect(input).toHaveAccessibleDescription('Choose a make or model');
  });

  it('can be disabled and exposes its size for styling', () => {
    const { container } = render(<Combobox {...required} items={makes} isDisabled size="compact" />);
    expect(screen.getByRole('combobox')).toBeDisabled();
    expect(container.querySelector('[data-size="compact"]')).not.toBeNull();
  });

  it('submits the selected key under its name', () => {
    const { container } = render(
      <form>
        <Combobox {...required} items={makes} name="make" defaultSelectedKey="toyota" />
      </form>,
    );
    expect(container.querySelector('input[name="make"]')).toHaveValue('toyota');
  });

  it('takes a known id, an autocomplete purpose and a hidden required text', () => {
    render(
      <Combobox
        {...required}
        items={makes}
        id="known-id"
        autoComplete="tel-country-code"
        isRequired
        requiredLabel="required"
      />,
    );
    const input = screen.getByRole('combobox', { name: 'Make or model required' });
    expect(input).toHaveAttribute('id', 'known-id');
    expect(input).toHaveAttribute('autocomplete', 'tel-country-code');
    expect(input).toBeRequired();
  });

  it('keeps browser suggestions off unless a purpose is given', () => {
    render(<Combobox {...required} items={makes} />);
    expect(screen.getByRole('combobox')).toHaveAttribute('autocomplete', 'off');
  });
});
