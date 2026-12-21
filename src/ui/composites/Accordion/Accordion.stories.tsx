import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';

import { Surface } from '@/ui/primitives/Surface';
import { Accordion } from './Accordion';

const linkList = (links: readonly string[]) => (
  <ul style={{ display: 'grid', gap: 8, padding: 0, listStyle: 'none' }}>
    {links.map((text) => (
      <li key={text}>
        <a href="#footer">{text}</a>
      </li>
    ))}
  </ul>
);

const footerItems = [
  { id: 'company', title: 'Company', content: linkList(['About CarChief', 'Careers', 'Contact us']) },
  {
    id: 'buying',
    title: 'Buying',
    content: linkList(['How importing works', 'Shipping and ports', 'Payment']),
  },
  { id: 'help', title: 'Help', content: linkList(['Frequently asked questions', 'Track my vehicle']) },
];

const faqItems = [
  {
    id: 'time',
    title: 'How long does shipping to Hambantota take?',
    content: <p>Usually four to six weeks from Japan, depending on the sailing schedule.</p>,
  },
  {
    id: 'docs',
    title: 'Which documents do I receive?',
    content: <p>The bill of lading, export certificate and inspection report, as soon as each is issued.</p>,
  },
];

const isWide = () => window.matchMedia('(width >= 48em)').matches;

const meta = {
  title: 'Composites/Accordion',
  component: Accordion,
  tags: ['autodocs'],
  args: { items: faqItems },
  argTypes: {
    headingLevel: { control: 'inline-radio', options: [2, 3, 4] },
    tone: { control: 'inline-radio', options: ['light', 'dark'] },
  },
  parameters: {
    docs: {
      description: {
        component: [
          'A list of disclosures: each title is a button inside a heading that shows and hides its content. Several items can be open at once.',
          '',
          '**Use** for frequently asked questions and for footer link groups on phones (`staticFrom="md"` shows them as plain headed lists from 48em). **Do not** hide information most visitors need.',
          '',
          '**Keyboard**',
          '',
          '| Key | Action |',
          '| --- | --- |',
          '| Tab | Moves between the item buttons and into open content |',
          '| Enter or Space | Opens or closes the item |',
          '',
          '**Accessibility.** Each button has `aria-expanded` and `aria-controls`; the content is a region named by the button. `headingLevel` keeps the page outline correct. The chevron is decorative.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Accordion>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const button = canvas.getByRole('button', { name: 'How long does shipping to Hambantota take?' });
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(button);
    await expect(button).toHaveAttribute('aria-expanded', 'true');
    await expect(
      canvas.getByRole('region', { name: 'How long does shipping to Hambantota take?' }),
    ).toBeVisible();
    await userEvent.keyboard(' ');
    await expect(button).toHaveAttribute('aria-expanded', 'false');
  },
};

export const FooterStaticFromMd: Story = {
  args: { items: footerItems, staticFrom: 'md', headingLevel: 2 },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    if (isWide()) {
      await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
      await expect(canvas.getByRole('link', { name: 'About CarChief' })).toBeVisible();
    } else {
      await userEvent.click(canvas.getByRole('button', { name: 'Company' }));
      await expect(canvas.getByRole('link', { name: 'About CarChief' })).toBeVisible();
    }
  },
};

export const OnDarkSurface: Story = {
  args: { items: footerItems, tone: 'dark' },
  decorators: [
    (Story) => (
      <Surface tone="dark">
        <div style={{ padding: 16 }}>
          <Story />
        </div>
      </Surface>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', { name: 'Help' }));
    await expect(canvas.getByRole('link', { name: 'Track my vehicle' })).toBeVisible();
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  args: {
    items: [
      {
        id: 'time',
        title: 'كم يستغرق الشحن إلى هامبانتوتا؟',
        content: <p>عادة من أربعة إلى ستة أسابيع من اليابان.</p>,
      },
      {
        id: 'docs',
        title: 'ما المستندات التي أستلمها؟',
        content: <p>بوليصة الشحن وشهادة التصدير وتقرير الفحص.</p>,
      },
    ],
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(document.documentElement).toHaveAttribute('dir', 'rtl');
    await userEvent.click(canvas.getByRole('button', { name: 'ما المستندات التي أستلمها؟' }));
    await expect(canvas.getByRole('region', { name: 'ما المستندات التي أستلمها؟' })).toBeVisible();
  },
};

export const Reflow320: Story = {
  args: { items: footerItems, staticFrom: 'md' },
  parameters: { viewport: { defaultViewport: 'reflow320' } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    if (!isWide()) await userEvent.click(canvas.getByRole('button', { name: 'Buying' }));
    await expect(canvas.getByRole('link', { name: 'How importing works' })).toBeVisible();
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
  },
};
