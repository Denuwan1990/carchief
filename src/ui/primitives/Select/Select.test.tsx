import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Select, type SelectOption } from './Select';

const ports: readonly SelectOption[] = [
  { value: 'colombo', label: 'Colombo' },
  { value: 'hambantota', label: 'Hambantota' },
  { value: 'mombasa', label: 'Mombasa' },
  { value: 'durban', label: 'Durban', isDisabled: true },
];

describe('Select', () => {
  it('renders a native select named by its visible label', () => {
    render(<Select label="Destination port" options={ports} />);
    const select = screen.getByRole('combobox', { name: 'Destination port' });
    expect(select.tagName).toBe('SELECT');
    expect(screen.getAllByRole('option')).toHaveLength(4);
  });

  it('keeps the label as the programmatic name when placed inline', () => {
    const { container } = render(<Select label="Make" labelPlacement="inline" options={ports} />);
    expect(screen.getByRole('combobox', { name: 'Make' })).toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute('data-label-placement', 'inline');
  });

  it('renders a placeholder option with an empty value selected by default', () => {
    render(<Select label="Destination port" placeholder="Select a port" options={ports} />);
    const select = screen.getByRole('combobox');
    expect(select).toHaveValue('');
    expect(screen.getByRole('option', { name: 'Select a port' })).toHaveProperty('selected', true);
  });

  it('works uncontrolled and reports the selected value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Select label="Destination port" defaultValue="colombo" options={ports} onChange={onChange} />);
    const select = screen.getByRole('combobox');
    expect(select).toHaveValue('colombo');
    await user.selectOptions(select, 'hambantota');
    expect(select).toHaveValue('hambantota');
    expect(onChange).toHaveBeenCalledWith('hambantota');
  });

  it('works controlled', async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [value, setValue] = useState('mombasa');
      return (
        <>
          <Select label="Destination port" value={value} options={ports} onChange={setValue} />
          <output>{value}</output>
        </>
      );
    }
    render(<Controlled />);
    await user.selectOptions(screen.getByRole('combobox'), 'Colombo');
    expect(screen.getByRole('status')).toHaveTextContent('colombo');
  });

  it('disables individual options and passes their language through', () => {
    render(
      <Select
        label="Language"
        options={[
          { value: 'en', label: 'English', lang: 'en' },
          { value: 'fr', label: 'Français', lang: 'fr' },
        ]}
      />,
    );
    expect(screen.getByRole('option', { name: 'Français' })).toHaveAttribute('lang', 'fr');
    render(<Select label="Port" options={ports} />);
    expect(screen.getByRole('option', { name: 'Durban' })).toBeDisabled();
  });

  it('marks the field invalid and describes it with the description and error', () => {
    render(
      <Select
        label="Destination port"
        options={ports}
        description="We ship to 40 ports worldwide."
        errorMessage="Select a destination port."
      />,
    );
    const select = screen.getByRole('combobox');
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(select).toHaveAccessibleDescription('We ship to 40 ports worldwide. Select a destination port.');
  });

  it('passes native attributes and states through', () => {
    render(
      <Select
        label="Country"
        name="country"
        autoComplete="country"
        options={ports}
        isRequired
        requiredLabel="required"
        isDisabled
      />,
    );
    const select = screen.getByRole('combobox', { name: 'Country required' });
    expect(select).toHaveAttribute('name', 'country');
    expect(select).toHaveAttribute('autocomplete', 'country');
    expect(select).toBeRequired();
    expect(select).toBeDisabled();
  });

  it('is reachable with the keyboard and calls onBlur when focus leaves', async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    render(<Select label="Destination port" defaultValue="colombo" options={ports} onBlur={onBlur} />);
    await user.tab();
    expect(screen.getByRole('combobox')).toHaveFocus();
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('renders the chevron as decorative', () => {
    const { container } = render(<Select label="Destination port" options={ports} />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
