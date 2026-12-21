import { render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { FieldDescription, FieldError, FieldLabel, FieldLegend, joinIds, useFieldIds } from './Field';

describe('useFieldIds', () => {
  it('returns distinct ids that stay stable across renders', () => {
    const { result, rerender } = renderHook(() => useFieldIds());
    const first = result.current;
    expect(new Set([first.inputId, first.descriptionId, first.errorId]).size).toBe(3);
    rerender();
    expect(result.current).toEqual(first);
  });

  it('uses a preferred input id when one is given', () => {
    const { result } = renderHook(() => useFieldIds('destination-port'));
    expect(result.current.inputId).toBe('destination-port');
    expect(result.current.descriptionId).not.toBe('destination-port');
  });
});

describe('joinIds', () => {
  it('joins present ids and returns undefined when none are present', () => {
    expect(joinIds('a', undefined, false, 'b')).toBe('a b');
    expect(joinIds(undefined, false)).toBeUndefined();
  });
});

describe('FieldLabel', () => {
  it('labels its control through htmlFor', () => {
    render(
      <>
        <FieldLabel htmlFor="email">Email address</FieldLabel>
        <input id="email" />
      </>,
    );
    expect(screen.getByRole('textbox', { name: 'Email address' })).toBeInTheDocument();
  });

  it('shows a decorative required mark and adds the hidden required text to the name', () => {
    const { container } = render(
      <>
        <FieldLabel htmlFor="name" isRequired requiredLabel="required">
          Full name
        </FieldLabel>
        <input id="name" />
      </>,
    );
    expect(screen.getByRole('textbox', { name: 'Full name required' })).toBeInTheDocument();
    expect(container.querySelector('[data-required-mark]')).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders no required text when the field is optional', () => {
    const { container } = render(<FieldLabel htmlFor="x">Phone number</FieldLabel>);
    expect(container.querySelector('[data-required-mark]')).toBeNull();
  });
});

describe('FieldLegend', () => {
  it('names a fieldset group', () => {
    render(
      <fieldset>
        <FieldLegend isRequired requiredLabel="required">
          Body type
        </FieldLegend>
      </fieldset>,
    );
    expect(screen.getByRole('group', { name: 'Body type required' })).toBeInTheDocument();
  });
});

describe('FieldDescription and FieldError', () => {
  it('describe a control through aria-describedby', () => {
    render(
      <>
        <input aria-label="Phone number" aria-describedby="hint err" aria-invalid="true" />
        <FieldDescription id="hint">Include the country code, for example +94.</FieldDescription>
        <FieldError id="err">Enter a phone number with a country code.</FieldError>
      </>,
    );
    expect(screen.getByRole('textbox')).toHaveAccessibleDescription(
      'Include the country code, for example +94. Enter a phone number with a country code.',
    );
  });

  it('shows an error icon so the error is not conveyed by colour alone', () => {
    render(<FieldError id="err">Select a destination port.</FieldError>);
    const error = screen.getByText('Select a destination port.');
    const icon = error.closest('[id="err"]')?.querySelector('svg');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
  });
});
