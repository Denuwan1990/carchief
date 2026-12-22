import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import type { ContactDetails, ContactIssues } from '@/domain';
import type { InterfaceLanguage } from '@/i18n';
import { renderInApp } from '@/test/renderApp';

import { ContactFields } from './ContactFields';
import { emptyContact } from './useRequestForm';

const visible = (text: string | null) => (text ?? '').replace(/[\u2066-\u2069]/g, '');

function renderContact(
  options: {
    readonly language?: InterfaceLanguage;
    readonly initial?: Partial<ContactDetails>;
    readonly issues?: ContactIssues;
  } = {},
) {
  const onChange = vi.fn<(value: ContactDetails) => void>();
  function Harness() {
    const [value, setValue] = useState<ContactDetails>({ ...emptyContact, ...options.initial });
    return (
      <ContactFields
        idPrefix="test"
        value={value}
        issues={options.issues ?? {}}
        onChange={(next) => {
          onChange(next);
          setValue(next);
        }}
      />
    );
  }
  renderInApp(<Harness />, {
    language: options.language ?? 'en',
    initialDestination: { countryCode: 'LK', portId: 'LKHBA' },
  });
  return { onChange };
}

const countryField = () => document.querySelector<HTMLInputElement>('#test-dial')!;
const optionTexts = () =>
  within(screen.getByRole('listbox'))
    .getAllByRole('option')
    .map((option) => visible(option.textContent));
const chosenCode = (onChange: ReturnType<typeof renderContact>['onChange']) =>
  onChange.mock.lastCall?.[0].contactCountryCode;

describe('ContactFields phone country', () => {
  it('starts empty and does not follow the delivery destination', () => {
    renderContact();
    expect(screen.getByRole('combobox', { name: 'Phone country code' })).toHaveValue('');
  });

  it('finds a country by name and stores its country code, not the calling code', async () => {
    const user = userEvent.setup();
    const { onChange } = renderContact();
    await user.type(countryField(), 'kenya');
    expect(optionTexts()).toEqual(['Kenya (+254)']);
    await user.keyboard('{ArrowDown}{Enter}');
    expect(chosenCode(onChange)).toBe('KE');
    expect(visible(countryField().value)).toBe('Kenya (+254)');
    expect(countryField()).toHaveFocus();
  });

  it('finds countries by calling code and keeps shared codes apart', async () => {
    const user = userEvent.setup();
    const { onChange } = renderContact();
    await user.type(countryField(), '+44');
    expect(optionTexts()).toEqual([
      'Guernsey (+44)',
      'Isle of Man (+44)',
      'Jersey (+44)',
      'United Kingdom (+44)',
    ]);
    expect(onChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole('option', { name: /Jersey/ }));
    expect(chosenCode(onChange)).toBe('JE');
    expect(visible(countryField().value)).toBe('Jersey (+44)');
  });

  it('accepts a complete calling code that belongs to one country, as browsers fill it in', async () => {
    const user = userEvent.setup();
    const { onChange } = renderContact();
    await user.type(countryField(), '+94');
    expect(chosenCode(onChange)).toBe('LK');
    await waitFor(() => {
      expect(visible(countryField().value)).toBe('Sri Lanka (+94)');
    });
  });

  it.each(['94', '0094', '٩٤'])('accepts the calling code without a plus sign: %s', async (text) => {
    const user = userEvent.setup();
    const { onChange } = renderContact();
    await user.type(countryField(), text);
    await waitFor(() => {
      expect(chosenCode(onChange)).toBe('LK');
    });
    expect(visible(countryField().value)).toBe('Sri Lanka (+94)');
  });

  it('keeps a shared calling code without a plus sign as a search', async () => {
    const user = userEvent.setup();
    const { onChange } = renderContact();
    await user.type(countryField(), '44');
    expect(onChange).not.toHaveBeenCalledWith(expect.objectContaining({ contactCountryCode: 'GB' }));
    expect(optionTexts()).toContain('United Kingdom (+44)');
  });

  it('says so when no country matches, and clears a choice when the text is cleared', async () => {
    const user = userEvent.setup();
    const { onChange } = renderContact({ initial: { contactCountryCode: 'KE' } });
    expect(visible(countryField().value)).toBe('Kenya (+254)');
    await user.clear(countryField());
    expect(chosenCode(onChange)).toBeNull();
    await user.type(countryField(), 'zzz');
    expect(screen.getByRole('listbox')).toHaveTextContent('No country or code matches');
  });

  it('is required only when the reply needs a phone, and links its error', async () => {
    const user = userEvent.setup();
    renderContact({ issues: { contactCountry: 'required' } });
    expect(countryField()).toHaveAccessibleDescription('Choose the country for your phone number');
    expect(countryField()).toBeInvalid();
    expect(countryField()).not.toBeRequired();
    await user.click(screen.getByRole('radio', { name: 'WhatsApp' }));
    expect(countryField()).toBeRequired();
    expect(screen.getByRole('combobox', { name: 'Phone country code required' })).toBe(countryField());
  });

  it.each([
    ['fr', 'royaume', 'Royaume-Uni (+44)'],
    ['fr', 'cote', 'Côte d’Ivoire (+225)'],
    ['ar', 'اليابان', 'اليابان (+81)'],
  ] as const)('searches in the page language (%s, %s)', async (language, typed, expected) => {
    const user = userEvent.setup();
    renderContact({ language });
    await user.type(countryField(), typed);
    expect(optionTexts()).toEqual([expected]);
  });

  it('isolates the calling code so it reads left to right in Arabic', async () => {
    const user = userEvent.setup();
    renderContact({ language: 'ar' });
    await user.type(countryField(), 'اليابان');
    expect(screen.getByRole('option').textContent).toContain('\u2066+81\u2069');
  });
});

describe('ContactFields messages', () => {
  it.each([
    ['name', 'Full name', 'Shorten your full name to 100 characters or fewer'],
    ['email', 'Email address', 'Shorten your email address to 254 characters or fewer'],
    ['phone', 'Phone number', 'Shorten your phone number to 32 characters or fewer'],
  ] as const)('gives the limit when the %s is too long', (field, label, message) => {
    renderContact({ initial: { replyBy: 'phone' }, issues: { [field]: 'tooLong' } });
    expect(screen.getByRole('textbox', { name: new RegExp(label) })).toHaveAccessibleDescription(message);
  });

  it('says which characters a phone number may hold, and how to add an extension', () => {
    renderContact({ initial: { replyBy: 'phone' }, issues: { phone: 'phoneCharacters' } });
    expect(screen.getByRole('textbox', { name: /Phone number/ })).toHaveAccessibleDescription(
      'Use only numbers, spaces and + ( ) - . / in the phone number. Add an extension after #',
    );
  });

  it('does not cut pasted text', () => {
    renderContact();
    for (const field of screen.getAllByRole('textbox')) expect(field).not.toHaveAttribute('maxlength');
  });
});
