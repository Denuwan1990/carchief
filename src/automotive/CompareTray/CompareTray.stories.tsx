import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, fn, userEvent, within } from 'storybook/test';

import type { StockId } from '@/domain';

import { CompareTray, type CompareTrayItem, type CompareTrayText } from './CompareTray';

const vehicles: readonly CompareTrayItem[] = [
  { stockId: 'STK165047' as StockId, title: '2024 Suzuki Swift Hybrid MZ' },
  { stockId: 'CCD-104420' as StockId, title: '2023 Mazda CX-5 25S L Package' },
  { stockId: 'CCD-104311' as StockId, title: '2022 Honda Vezel e:HEV Z' },
];

const text = (count: number): CompareTrayText => ({
  label: 'Vehicle comparison',
  title: 'Compare',
  count: `${String(count)} of 3 selected`,
  limit: count === 3 ? '3 of 3 selected. Remove a vehicle to add another.' : undefined,
  remove: (item) => `Remove ${item.title}, ${item.stockId}, from the comparison`,
  clear: 'Clear all',
  compareNow: 'Compare now',
  showList: 'Show compared vehicles',
});

const meta = {
  title: 'Automotive/CompareTray',
  component: CompareTray,
  tags: ['autodocs'],
  args: {
    items: vehicles.slice(0, 1),
    text: text(1),
    onRemove: fn(),
    onClear: fn(),
    onCompare: fn(),
  },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Fixed comparison tray. A named region with a pre-rendered status line: when three vehicles are selected the limit is announced once here, not on every card. Below 48em it collapses to a summary with a toggle (`aria-expanded`). After a removal, focus moves to the next remove button. In the app the tray registers its height with the sticky-inset registry, so keyboard focus is scrolled clear of it. The canvas shows the tray in place at the bottom of the frame.',
      },
    },
  },
} satisfies Meta<typeof CompareTray>;

export default meta;
type Story = StoryObj<typeof meta>;

export const OneVehicle: Story = {};

export const Full: Story = {
  args: { items: vehicles, text: text(3) },
  play: async ({ canvasElement, args }) => {
    const tray = within(canvasElement).getByRole('region', { name: 'Vehicle comparison' });
    await expect(within(tray).getByRole('status')).toHaveTextContent(
      '3 of 3 selected. Remove a vehicle to add another.',
    );
    await userEvent.click(within(tray).getByRole('button', { name: 'Compare now' }));
    await expect(args.onCompare).toHaveBeenCalledTimes(1);
  },
};

export const PhoneCollapsed: Story = {
  args: { items: vehicles.slice(0, 2), text: text(2) },
  globals: { viewport: { value: 'phone390' } },
};

/** Below 48em the list opens over the page; every remove button stays reachable at 320 px. */
export const Reflow320: Story = {
  args: { items: vehicles, text: text(3) },
  globals: { viewport: { value: 'reflow320' } },
  play: async ({ canvasElement }) => {
    const tray = within(within(canvasElement).getByRole('region', { name: 'Vehicle comparison' }));
    await userEvent.click(tray.getByRole('button', { name: 'Show compared vehicles' }));
    await expect(tray.getAllByRole('button', { name: /^Remove/ })).toHaveLength(3);
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};

const arabicText: CompareTrayText = {
  label: 'مقارنة المركبات',
  title: 'مقارنة',
  count: 'تم اختيار 3 من 3',
  limit: 'تم اختيار 3 من 3. أزل مركبة لإضافة أخرى.',
  remove: (item) => `إزالة ${item.title}، ${item.stockId}، من المقارنة`,
  clear: 'مسح الكل',
  compareNow: 'قارن الآن',
  showList: 'عرض المركبات المقارنة',
};

export const RightToLeft: Story = {
  args: { items: vehicles, text: arabicText },
  globals: { locale: 'ar' },
  play: async ({ canvasElement, args }) => {
    await expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    const tray = within(within(canvasElement).getByRole('region', { name: 'مقارنة المركبات' }));
    await userEvent.click(tray.getByRole('button', { name: /^إزالة 2024 Suzuki Swift/ }));
    await expect(args.onRemove).toHaveBeenCalledWith('STK165047');
  },
};
