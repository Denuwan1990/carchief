import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { Surface } from '@/ui';

import { ShippingRouteMap } from './ShippingRouteMap';

const ports = [
  { id: 'LKCMB', name: 'Colombo' },
  { id: 'LKHBA', name: 'Hambantota' },
  { id: 'KEMBA', name: 'Mombasa' },
  { id: 'ZADUR', name: 'Durban' },
  { id: 'AEJEA', name: 'Jebel Ali' },
  { id: 'BDCGP', name: 'Chattogram' },
];

const meta = {
  title: 'Sections/ShippingRouteMap',
  component: ShippingRouteMap,
  tags: ['autodocs'],
  args: {
    originName: 'Japan',
    ports,
    selectedPortId: null,
    caption: 'Schematic drawing of example routes, not a chart or a sailing schedule.',
  },
  decorators: [
    (Story) => (
      <Surface tone="dark">
        <div style={{ padding: '1rem', maxInlineSize: 760 }}>
          <Story />
        </div>
      </Surface>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          'An original schematic of example routes from Japan. It illustrates a port choice made elsewhere and is not a control. The selected route is solid, thicker and labelled, so it does not depend on colour. The drawing is hidden from assistive technology; the caption and the port list next to it carry the same information. It keeps its direction in right-to-left pages, because geography does not mirror. Below 48em only the two ends of the selected route are named.',
      },
    },
  },
} satisfies Meta<typeof ShippingRouteMap>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NoPortChosen: Story = {};

export const HambantotaChosen: Story = {
  args: {
    selectedPortId: 'LKHBA',
    caption:
      'Schematic drawing of example routes, not a chart or a sailing schedule. The solid line shows the example route to Hambantota.',
  },
  play: async ({ canvasElement }) => {
    const selected = canvasElement.querySelector('path[data-selected]');
    await expect(selected).toHaveAttribute('data-route', 'LKHBA');
    await expect(within(canvasElement).getByText('Hambantota')).toBeVisible();
  },
};

/** A port without a drawn route is left off the map; the port list still offers it. */
export const PortWithoutRoute: Story = {
  args: { ports: [...ports, { id: 'XXNEW', name: 'New port' }], selectedPortId: 'XXNEW' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByText('New port')).not.toBeInTheDocument();
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    originName: 'اليابان',
    ports: [{ id: 'KEMBA', name: 'مومباسا' }],
    selectedPortId: 'KEMBA',
    caption: 'رسم تخطيطي لمسارات على سبيل المثال، وليس خريطة ملاحية أو جدول إبحار.',
  },
  play: async ({ canvasElement }) => {
    const x = (text: string) => within(canvasElement).getByText(text).getBoundingClientRect().left;
    await expect(x('اليابان')).toBeGreaterThan(x('مومباسا'));
  },
};

export const Reflow320: Story = {
  globals: { viewport: { value: 'reflow320' } },
  args: { selectedPortId: 'ZADUR' },
  play: async () => {
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
