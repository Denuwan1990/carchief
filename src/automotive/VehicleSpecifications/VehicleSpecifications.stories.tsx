import type { Meta, StoryObj } from '@storybook/react-vite';

import { VehicleSpecifications } from './VehicleSpecifications';

const items = [
  { id: 'mileage', label: 'Mileage', value: '12,400 km' },
  { id: 'fuel', label: 'Fuel', value: 'Hybrid' },
  { id: 'transmission', label: 'Transmission', value: 'CVT' },
  { id: 'engine', label: 'Engine', value: '1,197 cc' },
];

const meta = {
  title: 'Automotive/VehicleSpecifications',
  component: VehicleSpecifications,
  tags: ['autodocs'],
  args: { items, label: 'Key specifications' },
  parameters: {
    docs: {
      description: {
        component:
          'Specifications as a description list (`dl`). `compact` (cards) shows values in a row and keeps the terms for screen readers; `full` (details and comparison) shows term and value pairs. Values arrive formatted for the reader\'s language (for example "12 400 km" in French).',
      },
    },
  },
} satisfies Meta<typeof VehicleSpecifications>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Compact: Story = {};
export const Full: Story = { args: { variant: 'full' } };
export const French: Story = {
  globals: { locale: 'fr' },
  args: {
    label: 'Caractéristiques principales',
    items: [
      { id: 'mileage', label: 'Kilométrage', value: '12 400 km' },
      { id: 'fuel', label: 'Carburant', value: 'Hybride rechargeable' },
      { id: 'transmission', label: 'Transmission', value: 'Automatique' },
    ],
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    label: 'المواصفات الرئيسية',
    items: [
      { id: 'mileage', label: 'المسافة المقطوعة', value: '12,400 كم' },
      { id: 'fuel', label: 'الوقود', value: 'هجين' },
      { id: 'transmission', label: 'ناقل الحركة', value: 'CVT' },
      { id: 'engine', label: 'المحرك', value: '1,197 سم³' },
    ],
  },
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  args: { variant: 'full' },
};
