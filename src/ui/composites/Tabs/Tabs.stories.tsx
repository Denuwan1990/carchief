import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';

import { Tabs } from './Tabs';

const countryItems = [
  {
    id: 'japan',
    label: 'Japan',
    content: <p>Auction and dealer stock from Japan, inspected before export from Yokohama.</p>,
  },
  {
    id: 'uk',
    label: 'United Kingdom',
    content: <p>Right-hand-drive vehicles from UK dealers, shipped from Southampton.</p>,
  },
  {
    id: 'thailand',
    label: 'Thailand',
    content: <p>Pickups and SUVs from Thailand, shipped from Laem Chabang.</p>,
  },
];

const manyItems = [
  'Hatchback',
  'Sedan',
  'SUV',
  'Pickup',
  'Van',
  'Wagon',
  'Coupe',
  'Convertible',
  'Minivan',
  'Truck',
].map((type) => ({
  id: type.toLowerCase(),
  label: type,
  content: <p>{type} vehicles currently in stock.</p>,
}));

const meta = {
  title: 'Composites/Tabs',
  component: Tabs,
  tags: ['autodocs'],
  args: { label: 'Source country', items: countryItems },
  parameters: {
    docs: {
      description: {
        component: [
          'Horizontal tabs built on React Aria `Tabs`, `TabList`, `Tab` and `TabPanel`. `label` names the tab list; each item supplies its tab label and panel content.',
          '',
          '**Use** to switch between peer views of the same content (vehicles by source country). **Do not** use tabs for navigation between pages (use links) or for content that should be read in sequence.',
          '',
          '**Keyboard**',
          '',
          '| Key | Action |',
          '| --- | --- |',
          '| Tab | Moves to the selected tab, then into its panel |',
          '| Arrow Left / Arrow Right | Selects the previous or next tab (reversed in right-to-left languages) and wraps |',
          '| Home / End | Selects the first or last tab |',
          '',
          '**Accessibility.** Each panel is named by its tab. A panel without focusable content becomes a tab stop so screen reader and keyboard users reach it. The selected tab uses an underline and a stronger text colour, not colour alone.',
          '',
          '**Responsive.** When the tabs do not fit, the tab list scrolls sideways instead of widening the page; focusing a tab scrolls it into view.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.tab();
    await expect(canvas.getByRole('tab', { name: 'Japan' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('tab', { name: 'United Kingdom' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    await expect(canvas.getByRole('tabpanel')).toHaveTextContent('Southampton');
    await userEvent.keyboard('{End}');
    await expect(canvas.getByRole('tab', { name: 'Thailand' })).toHaveAttribute('aria-selected', 'true');
  },
};

export const DefaultSelected: Story = {
  args: { defaultSelectedId: 'uk' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole('tab', { name: 'United Kingdom' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  },
};

export const ManyTabs: Story = {
  args: { label: 'Body type', items: manyItems },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('tab', { name: 'Hatchback' }));
    await userEvent.keyboard('{End}');
    const last = canvas.getByRole('tab', { name: 'Truck' });
    await expect(last).toHaveAttribute('aria-selected', 'true');
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    label: 'بلد المصدر',
    items: [
      { id: 'japan', label: 'اليابان', content: <p>سيارات من اليابان يتم فحصها قبل التصدير.</p> },
      { id: 'uk', label: 'المملكة المتحدة', content: <p>سيارات بمقود على اليمين من المملكة المتحدة.</p> },
      { id: 'thailand', label: 'تايلاند', content: <p>شاحنات صغيرة وسيارات رياضية من تايلاند.</p> },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    await userEvent.click(canvas.getByRole('tab', { name: 'اليابان' }));
    // In right-to-left text the next tab is to the left.
    await userEvent.keyboard('{ArrowLeft}');
    await expect(canvas.getByRole('tab', { name: 'المملكة المتحدة' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
  },
};

export const Reflow320: Story = {
  args: { label: 'Body type', items: manyItems },
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByRole('tab')).toHaveLength(10);
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
