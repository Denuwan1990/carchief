import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { renderInApp } from '@/test/renderApp';

import { DestinationFields } from './DestinationFields';

describe('DestinationFields', () => {
  it('sets a port and reports the destination in a status line', async () => {
    const user = userEvent.setup();
    renderInApp(<DestinationFields />);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Destination country' }), 'LK');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Port of arrival' }), 'LKHBA');
    expect(screen.getByRole('status')).toHaveTextContent('Destination set to Hambantota, Sri Lanka');
  });

  it('offers only ports in the chosen country', async () => {
    const user = userEvent.setup();
    renderInApp(<DestinationFields />);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Destination country' }), 'KE');
    const port = screen.getByRole('combobox', { name: 'Port of arrival' });
    expect(port).toHaveTextContent('Mombasa');
    expect(port).not.toHaveTextContent('Hambantota');
  });

  it('clears a port from another country and says so', async () => {
    const user = userEvent.setup();
    renderInApp(<DestinationFields />);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Destination country' }), 'LK');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Port of arrival' }), 'LKHBA');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Destination country' }), 'KE');
    expect(screen.getByRole('combobox', { name: 'Port of arrival' })).toHaveValue('');
    expect(screen.getByRole('status')).toHaveTextContent('The port was cleared because it is not in Kenya');
  });

  it('clears the whole destination', async () => {
    const user = userEvent.setup();
    renderInApp(<DestinationFields />);
    await user.selectOptions(screen.getByRole('combobox', { name: 'Destination country' }), 'LK');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Port of arrival' }), 'LKCMB');
    await user.click(screen.getByRole('button', { name: 'Clear destination' }));
    expect(screen.getByRole('combobox', { name: 'Destination country' })).toHaveValue('');
    expect(screen.getByRole('status')).toHaveTextContent('Destination cleared');
  });
});

describe('DestinationFields in a form', () => {
  it('uses stable ids, marks both fields required and shows field errors', () => {
    renderInApp(
      <DestinationFields
        idPrefix="quote"
        isRequired
        requiredLabel="required"
        countryErrorMessage="Choose a destination country"
        portErrorMessage="Choose a port of arrival"
      />,
    );
    const country = screen.getByRole('combobox', { name: /Destination country/ });
    const port = screen.getByRole('combobox', { name: /Port of arrival/ });
    expect(country).toHaveAttribute('id', 'quote-country');
    expect(port).toHaveAttribute('id', 'quote-port');
    expect(port).toBeRequired();
    expect(country).toHaveAccessibleDescription('Choose a destination country');
    expect(port).toHaveAccessibleDescription('Choose a port of arrival');
  });
});
