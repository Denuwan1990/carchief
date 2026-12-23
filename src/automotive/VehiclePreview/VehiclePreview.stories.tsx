import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import {
  arabicCardText,
  documentationImage,
  englishCardText,
  sampleVehicle,
  withOverrides,
} from '../sampleData';
import { VehiclePreview } from './VehiclePreview';

const details = [
  { id: 'year', label: 'Year', value: '2024' },
  { id: 'body', label: 'Body type', value: 'Hatchback' },
  { id: 'mileage', label: 'Mileage', value: '12,400 km' },
  { id: 'fuel', label: 'Fuel', value: 'Hybrid' },
  { id: 'transmission', label: 'Transmission', value: 'CVT' },
  { id: 'colour', label: 'Colour', value: 'Not stated' },
  { id: 'steering', label: 'Steering', value: 'Right-hand drive' },
  { id: 'source', label: 'Source country', value: 'Japan' },
];

const meta = {
  title: 'Automotive/VehiclePreview',
  component: VehiclePreview,
  tags: ['autodocs'],
  args: { vehicle: sampleVehicle, text: englishCardText, details },
  parameters: {
    docs: {
      description: {
        component: [
          'The body of the compact vehicle preview: photograph or labelled fallback, status badge and every detail as a labelled pair. It holds no strings and no routing; the dialog that hosts it supplies the title, price and next step.',
          '',
          '**Missing data.** A missing value is shown as "Not stated", never left out, so the list keeps the same shape for every vehicle.',
          '',
          '**Photographs.** The data says whether a photograph shows the listed vehicle (`isActualVehicle`). When it does not, or does not say, `photoNote` appears to say so in full.',
          '',
          '**Responsive.** Photograph above the details on phones; side by side from 48em.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof VehiclePreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText('Colour')).toBeVisible();
    await expect(canvas.getByText('Not stated')).toBeVisible();
  },
};

export const WithPhotoNote: Story = {
  args: {
    vehicle: withOverrides({ image: documentationImage }),
    photoNote: <p>The photo shows the same model, not this vehicle.</p>,
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/not this vehicle/)).toBeVisible();
  },
};

export const Reserved: Story = {
  args: { vehicle: withOverrides({ availability: 'reserved', isNewArrival: false }) },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    text: arabicCardText,
    details: [
      { id: 'year', label: 'السنة', value: '2024' },
      { id: 'colour', label: 'اللون', value: 'غير مذكور' },
    ],
  },
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  play: async () => {
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
