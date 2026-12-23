import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import { Surface } from '@/ui';

import {
  arabicCardText,
  documentationImage,
  englishCardText,
  sampleVehicle,
  withOverrides,
} from '../sampleData';
import { VehicleCard } from './VehicleCard';
import { VehicleCardSkeleton } from './VehicleCardSkeleton';

const meta = {
  title: 'Automotive/VehicleCard',
  component: VehicleCard,
  tags: ['autodocs'],
  args: {
    vehicle: sampleVehicle,
    text: englishCardText,
    isSaved: false,
    isCompared: false,
    onToggleSave: fn(),
    onToggleCompare: fn(),
    onNotify: fn(),
  },
  decorators: [
    (Story) => (
      <div style={{ maxInlineSize: 320 }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component: [
          'One vehicle summary used by every collection: Latest Arrivals, Premium (dark surface), Recommended and Search results. Differences come from props and the surrounding `Surface`, never from copies of the card.',
          '',
          '**Props in, callbacks out.** The card owns only hover and focus visuals. Saved and compared state come from the wishlist and compare features; it calls `onToggleSave(stockId)` and `onToggleCompare(stockId)`. The destination estimate is a slot. All wording and number formatting arrive through `text` (built by `useVehicleCardText` in the application), so the card holds no strings and works in any language.',
          '',
          '**Identity.** Keys, saved and compared lookups use the stock ID. Two vehicles can share a display name ("2021 Toyota Sienta G"); action names include the stock ID so they stay distinguishable for screen reader and voice users.',
          '',
          '**Accessibility.** `article` named by its heading (level set by the section outline). Save is an icon toggle with a constant name and `aria-pressed`. Compare keeps the visible word "Compare" at the start of its name (WCAG 2.5.3) and, when the comparison is full, becomes unavailable but stays focusable, with the limit as its description (a vehicle already compared can still be removed). Status uses icon and text, never colour alone. Stock ID and prices are left-to-right isolates inside right-to-left text. A missing photograph shows a fallback whose text is also exposed to assistive technology (a vehicle photo is never decorative). A price on request is a message, never 0.',
          '',
          '**Keyboard.** Tab order follows the card: Save (on the photo), the title (a link with `href`, a button with `onOpenDetails`), Compare, then Notify me (reserved vehicles). Enter or Space activates buttons; Enter follows the link.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof VehicleCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Priced: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('article', { name: '2024 Suzuki Swift Hybrid MZ' })).toBeInTheDocument();
    await userEvent.click(
      canvas.getByRole('button', { name: 'Save 2024 Suzuki Swift Hybrid MZ, STK165047' }),
    );
    await expect(args.onToggleSave).toHaveBeenCalledWith('STK165047');
  },
};

/** A photograph of the same model, not the listed vehicle, carries a visible label. */
export const WithImage: Story = {
  args: { vehicle: withOverrides({ image: documentationImage }), href: '#vehicle-STK165047' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('img', { name: /Suzuki Swift.*Representative photo/ })).toBeVisible();
    await expect(canvas.getByText('Representative photo')).toBeVisible();
  },
};

/** A photograph of the listed vehicle itself. The demonstration has none; the data of a service can say so. */
export const WithActualPhoto: Story = {
  args: { vehicle: withOverrides({ image: { ...documentationImage, isActualVehicle: true } }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('img', { name: 'Suzuki Swift, photo of this vehicle' })).toBeVisible();
    await expect(canvas.queryByText('Representative photo')).not.toBeInTheDocument();
  },
};

export const Discounted: Story = {
  args: {
    vehicle: withOverrides({
      stockId: 'CCD-104233' as typeof sampleVehicle.stockId,
      make: 'Toyota',
      model: 'Land Cruiser Prado',
      variant: 'TX',
      year: 2021,
      isNewArrival: false,
      fuel: 'diesel',
      transmission: 'automatic',
      mileageKm: 48600,
      engineCc: 2754,
      price: { kind: 'discounted', amountUsd: 52800, previousUsd: 55500 },
    }),
  },
};

export const PriceOnRequest: Story = {
  args: { vehicle: withOverrides({ price: { kind: 'onRequest' } }) },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Price on request')).toBeInTheDocument();
  },
};

export const Reserved: Story = {
  args: { vehicle: withOverrides({ availability: 'reserved', isNewArrival: false }) },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /^Notify me about/ }));
    await expect(args.onNotify).toHaveBeenCalledWith('STK165047');
  },
};

export const Unavailable: Story = {
  args: { vehicle: withOverrides({ availability: 'unavailable', isNewArrival: false }) },
};

export const MissingPhoto: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText('Photo not available')).toBeInTheDocument();
  },
};

/** With `onOpenDetails` the title is a button. Pressing the photo area opens the details too, but it is not a second keyboard stop. */
export const OpensDetails: Story = {
  args: { onOpenDetails: fn() },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: /view details/ }));
    await expect(args.onOpenDetails).toHaveBeenCalledWith('STK165047');
    const card = canvas.getByRole('article').getBoundingClientRect();
    const underPhoto = document.elementFromPoint(card.left + card.width / 2, card.top + 100);
    await expect(underPhoto).toBe(canvas.getByRole('button', { name: /view details/ }));
    await userEvent.click(canvas.getByRole('button', { name: /^Save / }));
    await expect(args.onOpenDetails).toHaveBeenCalledTimes(1);
  },
};

export const LongTitle: Story = {
  args: {
    vehicle: withOverrides({
      stockId: 'CCD-104610' as typeof sampleVehicle.stockId,
      make: 'Mitsubishi',
      model: 'Outlander PHEV',
      variant: 'P Executive Package Seven-Seat S-AWC',
      year: 2023,
      fuel: 'pluginHybrid',
    }),
  },
};

export const Saved: Story = { args: { isSaved: true } };

export const Compared: Story = {
  args: { isCompared: true },
  play: async ({ canvasElement }) => {
    const compare = within(canvasElement).getByRole('button', { name: /^Compare/ });
    await expect(compare).toHaveAttribute('aria-pressed', 'true');
  },
};

export const CompareLimitReached: Story = {
  args: { compareLimitMessage: 'Comparison is full (3 of 3). Remove a vehicle to add another.' },
  play: async ({ canvasElement }) => {
    const compare = within(canvasElement).getByRole('button', { name: /^Compare/ });
    await expect(compare).toHaveAccessibleDescription(
      'Comparison is full (3 of 3). Remove a vehicle to add another.',
    );
  },
};

export const WithDestinationEstimate: Story = {
  args: { estimate: 'Estimated shipping to Hambantota: USD 1,450 (demonstration)' },
};

export const Loading: Story = {
  render: () => <VehicleCardSkeleton />,
};

export const PremiumOnDarkSurface: Story = {
  args: {
    layout: 'premium',
    vehicle: withOverrides({ make: 'Lexus', model: 'RX', variant: '450h Version L', year: 2022 }),
  },
  decorators: [
    (Story) => (
      <Surface tone="dark">
        <div style={{ padding: 24 }}>
          <Story />
        </div>
      </Surface>
    ),
  ],
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: { text: arabicCardText },
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  decorators: [
    (Story) => (
      <div style={{ inlineSize: 288 }}>
        <Story />
      </div>
    ),
  ],
};
