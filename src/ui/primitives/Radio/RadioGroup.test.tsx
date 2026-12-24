import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import { RadioGroup } from './RadioGroup';

const options = [
  { value: 'email', label: 'Email' },
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'phone', label: 'Phone call' },
];

function Example({ errorMessage }: { readonly errorMessage?: string }) {
  const [value, setValue] = useState('email');
  return (
    <RadioGroup
      label="Reply by"
      name="reply"
      options={options}
      value={value}
      onChange={setValue}
      errorMessage={errorMessage}
    />
  );
}

describe('RadioGroup', () => {
  it('is a group named by its legend with one native radio per option', () => {
    render(<Example />);
    const group = screen.getByRole('group', { name: 'Reply by' });
    expect(group.tagName).toBe('FIELDSET');
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(screen.getByRole('radio', { name: 'Email' })).toBeChecked();
  });

  it('changes the value with arrow keys, like any native radio group', async () => {
    const user = userEvent.setup();
    render(<Example />);
    await user.click(screen.getByRole('radio', { name: 'Email' }));
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', { name: 'WhatsApp' })).toBeChecked();
  });

  it('links a group error to the fieldset', () => {
    render(<Example errorMessage="Choose how we should reply" />);
    expect(screen.getByRole('group', { name: 'Reply by' })).toHaveAccessibleDescription(
      'Choose how we should reply',
    );
  });

  it.each([true, false])('says on every native radio whether a choice is required (%s)', (isRequired) => {
    render(
      <RadioGroup
        label="Reply by"
        name="reply"
        options={options}
        value=""
        onChange={() => undefined}
        isRequired={isRequired}
        requiredLabel="required"
      />,
    );
    const radios = screen.getAllByRole<HTMLInputElement>('radio');
    expect(radios.map((radio) => radio.required)).toEqual(options.map(() => isRequired));
  });
});
