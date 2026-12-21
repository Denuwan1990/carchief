import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Checkbox } from './Checkbox';
import { CheckboxGroup } from './CheckboxGroup';

describe('Checkbox', () => {
  it('renders a native checkbox named by its label', () => {
    render(<Checkbox>Hybrid</Checkbox>);
    const checkbox = screen.getByRole('checkbox', { name: 'Hybrid' });
    expect(checkbox.tagName).toBe('INPUT');
    expect(checkbox).not.toBeChecked();
  });

  it('toggles when the label text is clicked, because label and control share one target', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Checkbox onChange={onChange}>Hybrid</Checkbox>);
    await user.click(screen.getByText('Hybrid'));
    expect(screen.getByRole('checkbox')).toBeChecked();
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('toggles with the Space key', async () => {
    const user = userEvent.setup();
    render(<Checkbox defaultSelected>Right-hand drive</Checkbox>);
    await user.tab();
    const checkbox = screen.getByRole('checkbox', { name: 'Right-hand drive' });
    expect(checkbox).toHaveFocus();
    expect(checkbox).toBeChecked();
    await user.keyboard(' ');
    expect(checkbox).not.toBeChecked();
  });

  it('works controlled', async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [selected, setSelected] = useState(false);
      return (
        <>
          <Checkbox isSelected={selected} onChange={setSelected}>
            Email me new arrivals
          </Checkbox>
          <output>{String(selected)}</output>
        </>
      );
    }
    render(<Controlled />);
    await user.click(screen.getByRole('checkbox'));
    expect(screen.getByRole('status')).toHaveTextContent('true');
    expect(screen.getByRole('checkbox')).toBeChecked();
  });

  it('is described by its description', () => {
    render(
      <Checkbox description="One email a week, unsubscribe at any time.">Email me new arrivals</Checkbox>,
    );
    expect(screen.getByRole('checkbox')).toHaveAccessibleDescription(
      'One email a week, unsubscribe at any time.',
    );
  });

  it('supports the indeterminate (mixed) state', () => {
    render(<Checkbox isIndeterminate>All body types</Checkbox>);
    expect(screen.getByRole('checkbox', { name: 'All body types' })).toBePartiallyChecked();
  });

  it('is disabled natively and passes name and value through', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Checkbox name="fuel" value="hybrid" isDisabled onChange={onChange}>
        Hybrid
      </Checkbox>,
    );
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toBeDisabled();
    expect(checkbox).toHaveAttribute('name', 'fuel');
    expect(checkbox).toHaveAttribute('value', 'hybrid');
    await user.click(screen.getByText('Hybrid'));
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe('CheckboxGroup', () => {
  it('groups checkboxes in a fieldset named by its legend', () => {
    render(
      <CheckboxGroup label="Fuel type" description="Choose one or more.">
        <Checkbox>Petrol</Checkbox>
        <Checkbox>Hybrid</Checkbox>
      </CheckboxGroup>,
    );
    const group = screen.getByRole('group', { name: 'Fuel type' });
    expect(group.tagName).toBe('FIELDSET');
    expect(group).toHaveAccessibleDescription('Choose one or more.');
  });

  it('shows a visible error and adds it to the group description', () => {
    render(
      <CheckboxGroup label="Fuel type" errorMessage="Select at least one fuel type.">
        <Checkbox>Petrol</Checkbox>
      </CheckboxGroup>,
    );
    const group = screen.getByRole('group', { name: 'Fuel type' });
    expect(group).toHaveAccessibleDescription('Select at least one fuel type.');
    expect(group).toHaveAttribute('data-invalid', 'true');
    expect(screen.getByText('Select at least one fuel type.')).toBeVisible();
  });

  it('exposes the column layout for styling', () => {
    render(
      <CheckboxGroup label="Body type" columns={2}>
        <Checkbox>Hatchback</Checkbox>
        <Checkbox>Sedan</Checkbox>
      </CheckboxGroup>,
    );
    expect(screen.getByRole('group')).toHaveAttribute('data-columns', '2');
  });
});
