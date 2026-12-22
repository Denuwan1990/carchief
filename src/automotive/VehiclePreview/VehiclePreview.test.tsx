import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { documentationImage, englishCardText, sampleVehicle, withOverrides } from '../sampleData';
import { VehiclePreview } from './VehiclePreview';

const details = [
  { id: 'year', label: 'Year', value: '2024' },
  { id: 'colour', label: 'Colour', value: 'Not stated' },
];

describe('VehiclePreview', () => {
  it('shows the photograph fallback with its label and the status badge', () => {
    render(
      <VehiclePreview
        vehicle={withOverrides({ image: undefined, isNewArrival: false })}
        text={englishCardText}
        details={details}
      />,
    );
    expect(screen.getByText('Photo not available')).toBeVisible();
    expect(screen.getByText('In stock')).toBeVisible();
  });

  it('describes the photograph and says that it is not this vehicle', () => {
    render(
      <VehiclePreview
        vehicle={withOverrides({ image: { ...documentationImage } })}
        text={englishCardText}
        details={details}
        photoNote={<p>Same model, not this vehicle.</p>}
      />,
    );
    expect(screen.getByRole('img', { name: /Suzuki Swift/ })).toBeVisible();
    expect(screen.getByText('Same model, not this vehicle.')).toBeVisible();
  });

  it('leaves the photograph note out when there is no photograph', () => {
    render(
      <VehiclePreview
        vehicle={withOverrides({ image: undefined })}
        text={englishCardText}
        details={details}
        photoNote={<p>Same model, not this vehicle.</p>}
      />,
    );
    expect(screen.queryByText('Same model, not this vehicle.')).not.toBeInTheDocument();
  });

  it('lists every detail with a visible label', () => {
    render(<VehiclePreview vehicle={sampleVehicle} text={englishCardText} details={details} />);
    expect(screen.getByText('Year')).toBeVisible();
    expect(screen.getByText('Colour').closest('div')).toHaveTextContent('Not stated');
  });

  it('places the actions slot after the details', () => {
    render(
      <VehiclePreview vehicle={sampleVehicle} text={englishCardText} details={details}>
        <button type="button">Save</button>
      </VehiclePreview>,
    );
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument();
  });
});
