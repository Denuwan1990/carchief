import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, within } from 'storybook/test';

import { Container } from './Container';

const panel = {
  padding: 16,
  backgroundColor: 'var(--cc-color-surface-muted)',
  borderRadius: 'var(--cc-radius-card)',
};

const meta = {
  title: 'Primitives/Container',
  component: Container,
  tags: ['autodocs'],
  args: {
    children: (
      <div style={panel}>
        <p>Japanese used cars shipped to Colombo, Hambantota, Mombasa and more than 40 other ports.</p>
      </div>
    ),
  },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: [
          'Page-width wrapper. Centres content up to the layout maximum (1216 px of content) and adds the responsive page margin (16, 24 or 32 px) on both inline sides.',
          '',
          '**Use** inside full-bleed bands (hero, dark sections, footer) so their content lines up with the rest of the page. **Do not use** for card or form widths; those come from the grid.',
          '',
          '**Accessibility.** `as` picks the element: `main`, `header`, `footer` or `section`. A `section` becomes a named region only with `aria-labelledby` (preferred, pointing at its heading) or `aria-label`. Use one `main` per page.',
          '',
          '**Layout.** Uses logical properties, so it mirrors in right-to-left pages; it never causes horizontal scrolling at 320 px.',
        ].join('\n'),
      },
    },
  },
} satisfies Meta<typeof Container>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const AsNamedSection: Story = {
  render: (args) => (
    <Container {...args} as="section" aria-labelledby="container-heading">
      <h2 id="container-heading">Latest stock</h2>
      <div style={panel}>
        <p>STK165047 · 2024 Suzuki Swift Hybrid · Ready to ship to Hambantota</p>
      </div>
    </Container>
  ),
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('region', { name: 'Latest stock' })).toBeInTheDocument();
  },
};

export const RightToLeft: Story = {
  globals: { locale: 'ar' },
  render: (args) => (
    <Container {...args}>
      <div style={panel}>
        <p>سيارات يابانية مستعملة تُشحن إلى كولومبو وهامبانتوتا ومومباسا.</p>
      </div>
    </Container>
  ),
};

export const Reflow320: Story = {
  parameters: { viewport: { defaultViewport: 'reflow320' } },
};
