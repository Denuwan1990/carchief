import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, waitFor } from 'storybook/test';

import { InventoryError, localReferenceData, type ReferenceData } from '@/services';

import { ReferenceDataGate } from './ReferenceDataGate';

/** What a visitor sees before the site has its search options. In local mode this never shows. */
function Start({ load }: { readonly load: () => Promise<ReferenceData> }) {
  return (
    <ReferenceDataGate initial={null} source={{ load }}>
      {() => (
        <main>
          <h1>The site</h1>
        </main>
      )}
    </ReferenceDataGate>
  );
}

const meta = {
  title: 'App/Start in HTTP mode',
  component: Start,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Start>;

export default meta;
type Story = StoryObj<typeof meta>;

const failure = () => Promise.reject(new InventoryError('unavailable', 'Simulated failure'));

export const Loading: Story = {
  args: { load: () => new Promise(() => undefined) },
  play: async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Loading the vehicle search'));
  },
};

export const Failed: Story = {
  args: { load: failure },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('alert')).toHaveTextContent('We could not load the vehicle search');
  },
};

export const FailedArabic: Story = {
  args: { load: failure },
  globals: { locale: 'ar' },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole('button')).toBeInTheDocument();
  },
};

let attempts = 0;
export const WorksOnTheSecondTry: Story = {
  args: {
    load: () => {
      attempts += 1;
      return attempts === 1 ? failure() : Promise.resolve(localReferenceData());
    },
  },
  beforeEach: () => {
    attempts = 0;
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: 'Try again' }));
    await waitFor(() => expect(canvas.getByRole('heading', { name: 'The site' })).toHaveFocus());
  },
};
