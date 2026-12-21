import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { TextField } from './TextField';

describe('TextField', () => {
  it('renders a native input named by its visible label', () => {
    render(<TextField label="Full name" />);
    const input = screen.getByRole('textbox', { name: 'Full name' });
    expect(input.tagName).toBe('INPUT');
    expect(input).toHaveAttribute('type', 'text');
  });

  it('is described by its description', () => {
    render(
      <TextField label="Phone number" type="tel" description="Include the country code, for example +94." />,
    );
    expect(screen.getByRole('textbox', { name: 'Phone number' })).toHaveAccessibleDescription(
      'Include the country code, for example +94.',
    );
  });

  it('marks the field invalid and adds the visible error to the description', () => {
    render(
      <TextField
        label="Email address"
        type="email"
        description="We reply within one working day."
        errorMessage="Enter an email address in the format name@example.com."
      />,
    );
    const input = screen.getByRole('textbox', { name: 'Email address' });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(
      'We reply within one working day. Enter an email address in the format name@example.com.',
    );
    expect(screen.getByText('Enter an email address in the format name@example.com.')).toBeVisible();
  });

  it('is not marked invalid without an error', () => {
    render(<TextField label="Full name" />);
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-describedby');
  });

  it('works uncontrolled with a default value and reports each change', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TextField label="Stock ID" defaultValue="STK" onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Stock ID' });
    await user.type(input, '165047');
    expect(input).toHaveValue('STK165047');
    expect(onChange).toHaveBeenLastCalledWith('STK165047');
  });

  it('works controlled', async () => {
    const user = userEvent.setup();
    function Controlled() {
      const [value, setValue] = useState('');
      return (
        <>
          <TextField
            label="Model code"
            value={value}
            onChange={(next) => {
              setValue(next.toUpperCase());
            }}
          />
          <output>{value}</output>
        </>
      );
    }
    render(<Controlled />);
    await user.type(screen.getByRole('textbox', { name: 'Model code' }), 'zc33s');
    expect(screen.getByRole('textbox')).toHaveValue('ZC33S');
    expect(screen.getByRole('status')).toHaveTextContent('ZC33S');
  });

  it('passes native attributes through', () => {
    render(
      <TextField
        label="Email address"
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        placeholder="name@example.com"
        dir="ltr"
        maxLength={120}
        isRequired
      />,
    );
    const input = screen.getByRole('textbox', { name: 'Email address' });
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('name', 'email');
    expect(input).toHaveAttribute('autocomplete', 'email');
    expect(input).toHaveAttribute('inputmode', 'email');
    expect(input).toHaveAttribute('placeholder', 'name@example.com');
    expect(input).toHaveAttribute('dir', 'ltr');
    expect(input).toHaveAttribute('maxlength', '120');
    expect(input).toBeRequired();
  });

  it('adds the hidden required text to the label when given', () => {
    render(<TextField label="Full name" isRequired requiredLabel="required" />);
    expect(screen.getByRole('textbox', { name: 'Full name required' })).toBeRequired();
  });

  it('supports disabled and read-only states natively', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <>
        <TextField label="Port" defaultValue="Hambantota" isDisabled onChange={onChange} />
        <TextField label="Stock ID" defaultValue="STK165047" isReadOnly onChange={onChange} />
      </>,
    );
    expect(screen.getByRole('textbox', { name: 'Port' })).toBeDisabled();
    const readOnly = screen.getByRole('textbox', { name: 'Stock ID' });
    expect(readOnly).toHaveAttribute('readonly');
    await user.type(readOnly, 'x');
    expect(readOnly).toHaveValue('STK165047');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('renders a native textarea when multiline', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TextField label="Message" multiline rows={5} onChange={onChange} />);
    const textarea = screen.getByRole('textbox', { name: 'Message' });
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea).toHaveAttribute('rows', '5');
    await user.type(textarea, 'Hi');
    expect(onChange).toHaveBeenLastCalledWith('Hi');
  });

  it('is reachable with the keyboard and calls onBlur when focus leaves', async () => {
    const user = userEvent.setup();
    const onBlur = vi.fn();
    render(<TextField label="Full name" onBlur={onBlur} />);
    await user.tab();
    expect(screen.getByRole('textbox', { name: 'Full name' })).toHaveFocus();
    await user.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });

  it('renders search and number types with their native roles', () => {
    render(
      <>
        <TextField label="Search stock" type="search" />
        <TextField label="Year" type="number" />
      </>,
    );
    expect(screen.getByRole('searchbox', { name: 'Search stock' })).toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Year' })).toBeInTheDocument();
  });

  it('uses a given id for the input', () => {
    render(<TextField id="contact-email" label="Email address" type="email" />);
    expect(screen.getByRole('textbox')).toHaveAttribute('id', 'contact-email');
  });
});
